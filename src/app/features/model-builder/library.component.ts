import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../icon';
import { SymbolThumbnailComponent } from '../knowledge/symbol-thumbnail.component';
import { CATALOG, DOMAIN_NAMES, Entry, getProfile } from '../knowledge/catalog';

type View = 'All' | 'Favorites' | 'Recent';
interface Section { name: string; entries: Entry[]; }

const labels: Record<string, string> = {
  'HYDRAULIC.MOTOR_PUMP': 'Motor-driven pump',
  'HYDRAULIC.REHEATER': 'Fluid reheating',
  'HYDRAULIC.RESERVOIR': 'Open storage basin',
  'HYDRAULIC.TANK': 'Closed storage vessel',
  'HYDRAULIC.FILTER': 'Debris removal',
  'HYDRAULIC.DIAPHRAGM': 'Flow restriction',
  'HYDRAULIC.MANUAL_VALVE': 'Manual isolation',
  'HYDRAULIC.MOTORIZED_VALVE': 'Powered isolation',
  'HYDRAULIC.CHECK_VALVE': 'Reverse flow prevention',
  'HYDRAULIC.RELIEF_VALVE': 'Pressure relief',
  'HYDRAULIC.TESTER': 'Flow observation point',
  'HYDRAULIC.TEST_LINK': 'Attach a tester to a pipe',
  'HYDRAULIC.LINK': 'Route a process pipe',
};

const aliases: Record<string, string> = {
  'HYDRAULIC.MOTOR_PUMP': 'pompe motopompe',
  'HYDRAULIC.CHECK_VALVE': 'clapet antiretour',
  'HYDRAULIC.RESERVOIR': 'bassin',
  'HYDRAULIC.LINK': 'pipe tuyau conduite',
  'HYDRAULIC.TEST_LINK': 'lien testeur',
  'IC.VOTING_LOGIC': 'vote voteur 1oo2 2oo3 2oo4',
};

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
}

function matches(item: Entry, needle: string): boolean {
  const hints = [
    item.name, item.kbClass, item.category, item.groupLabel, item.rating, item.description,
    item.reliabilityRole, item.testCriterion, aliases[item.kbClass], labels[item.kbClass],
    item.category.includes('Fan') ? 'ventilateur' : '',
    item.category.includes('Valve') ? 'vanne' : '',
    item.category.includes('Sensor') ? 'capteur' : '',
    item.reliabilityRole === 'TESTER' ? 'testeur' : '',
  ];
  return hints.some(hint => hint && normalize(hint).includes(needle));
}

function preferenceIds(id: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(id) ?? '[]');
    return Array.isArray(value) ? value.filter(v => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function persistIds(id: string, values: string[]): void {
  try { localStorage.setItem(id, JSON.stringify(values)); }
  catch { /* Preferences remain usable when browser storage is disabled. */ }
}

@Component({
  selector: 'nps-library',
  standalone: true,
  imports: [RouterLink, IconComponent, SymbolThumbnailComponent],
  templateUrl: './library.component.html',
  styleUrl: './library.component.scss'
})
export class LibraryComponent implements OnChanges {
  @Input() domain = 'hydraulic';
  @Output() place = new EventEmitter<Entry>();

  readonly domains = DOMAIN_NAMES;
  readonly views: View[] = ['All', 'Favorites', 'Recent'];
  readonly labels = labels;
  readonly shortcuts = [
    {id: 'HYDRAULIC.LINK', icon: 'connect', name: 'Pipe'},
    {id: 'HYDRAULIC.TESTER', icon: 'test', name: 'Tester'},
    {id: 'HYDRAULIC.TEST_LINK', icon: 'link', name: 'Test link'},
  ].map(item => ({...item, entry: CATALOG.find(entry => entry.kbClass === item.id)!}));

  private readonly favoritesId = 'nexuspsa.library.favorites';
  readonly favorites = new Set(preferenceIds(this.favoritesId));
  private recent: string[] = [];
  private get recentId() { return 'nexuspsa.library.recent.' + this.domain; }
  private entries: Entry[] = [];
  private readonly collapsed = new Set<string>();
  private readonly searchCollapsed = new Set<string>();
  readonly details = new Map<string, string>();

  view: View = 'All';
  sections: Section[] = [];
  query = '';
  role = '';
  roles: string[] = [];
  count = 0;

  ngOnChanges(): void {
    this.entries = CATALOG.filter(c => c.domain === this.domain);
    this.roles = [...new Set(this.entries.map(e => this.roleOf(e)))].sort();
    this.recent = preferenceIds(this.recentId);
    this.details.clear();
    for (const entry of this.entries) {
      const profile = getProfile(entry.kbClass);
      const status = this.isTool(entry) ? 'Connection tool'
        : profile.rules.length || profile.modes.length
          ? profile.rules.length + ' rules · ' + profile.modes.length + ' failure modes'
          : 'Symbol only';
      this.details.set(entry.kbClass, [entry.name, entry.description, entry.kbClass, status].join('\n'));
    }
    this.collapsed.clear();
    this.reset();
  }

  isTool(entry: Entry): boolean {
    return entry.reliabilityRole === 'TEST_LINK' || entry.kbClass === 'HYDRAULIC.LINK';
  }

  private roleOf(entry: Entry): string {
    if (this.isTool(entry)) return 'Connection';
    return entry.reliabilityRole?.replaceAll('_', ' ') ?? 'Component';
  }

  reset(): void {
    this.view = 'All';
    this.role = '';
    this.filter('');
  }

  filter(value: string): void {
    this.query = value;
    this.searchCollapsed.clear();
    this.refresh();
  }

  refresh(): void {
    const needle = normalize(this.query);
    const entries = this.entries.filter(entry =>
      (this.view !== 'Favorites' || this.favorites.has(entry.kbClass)) &&
      (this.view !== 'Recent' || this.recent.includes(entry.kbClass)) &&
      (!this.role || this.role === this.roleOf(entry)) && (!needle || matches(entry, needle))
    );
    this.count = entries.length;
    if (this.view === 'Recent') {
      entries.sort((a, b) => this.recent.indexOf(a.kbClass) - this.recent.indexOf(b.kbClass));
    }
    const groups = new Map<string, Entry[]>();
    for (const entry of entries) {
      const key = this.view === 'Recent' ? 'Recently chosen' : this.isTool(entry) ? 'Connections' : entry.groupLabel;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(entry);
    }
    // Put domain-specific components before shared modelling tools.
    const rank = (name: string) => ['Connections', 'Reliability Structure'].indexOf(name);
    this.sections = Array.from(groups, ([name, items]) => ({name, entries: items}))
      .sort((a, b) => rank(a.name) - rank(b.name));
  }

  get folded(): Set<string> {
    return this.query || this.role || this.view !== 'All' ? this.searchCollapsed : this.collapsed;
  }

  toggle(name: string): void {
    if (this.folded.has(name)) this.folded.delete(name);
    else this.folded.add(name);
  }

  favorite(entry: Entry): void {
    const id = entry.kbClass;
    if (this.favorites.has(id)) this.favorites.delete(id);
    else this.favorites.add(id);
    persistIds(this.favoritesId, [...this.favorites]);
    this.refresh();
  }

  private remember(item: Entry): void {
    this.recent = [item.kbClass, ...this.recent.filter(id => id !== item.kbClass)].slice(0, 15);
    persistIds(this.recentId, this.recent);
    if (this.view === 'Recent') this.refresh();
  }

  pick(item: Entry): void {
    this.remember(item);
    this.place.emit(item);
  }

  startDrag(event: DragEvent, item: Entry): void {
    if (!event.dataTransfer || this.isTool(item)) return;
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('text/plain', item.kbClass);
    const preview = (event.currentTarget as HTMLElement).querySelector('img');
    if (preview) event.dataTransfer.setDragImage(preview, 22, 18);
  }

  endDrag(event: DragEvent, item: Entry): void {
    if (event.dataTransfer?.dropEffect === 'copy') this.remember(item);
  }
}
