import { Component, ElementRef, HostListener, OnDestroy, ViewChild, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet, UrlTree } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { IconComponent } from './icon';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}
interface WorkspaceTab extends NavItem { url: UrlTree }
interface SearchResult {
  name: string;
  description: string;
  select: () => void;
  icon?: string;
}

const sidebarPref = 'nexuspsa.sidebar.compact';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet, IconComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnDestroy {
  readonly navigation = [
    {
      label: 'Model builders',
      items: [
        { label: 'Hydraulic', route: '/model-builder/hydraulic', icon: 'hydraulic' },
        { label: 'Electrical', route: '/model-builder/electrical', icon: 'electrical' },
        { label: 'I&C', route: '/model-builder/ic', icon: 'ic' },
        { label: 'HVAC', route: '/model-builder/hvac', icon: 'hvac' }
      ]
    },
    {
      label: 'Fault tree',
      items: [
        { label: 'FT Generation', route: '/generation', icon: 'ft' },
        { label: 'Generated FT', route: '/generated-ft', icon: 'tree' }
      ]
    },
    {
      label: 'Knowledge base',
      items: [
        { label: 'Component Classes', route: '/knowledge-base', icon: 'classes' },
        { label: 'Rules & Failure Modes', route: '/knowledge-base/rules', icon: 'rules' }
      ]
    }
  ];
  private readonly pages = this.navigation.flatMap(group => group.items);
  private readonly subscription: Subscription;
  private searchItems: SearchResult[] = [];
  private preferredCompact?: boolean;
  private scrollFrame = 0;
  @ViewChild('tabs', {static:true}) private tabs!: ElementRef<HTMLElement>;
  @ViewChild('picker', {static:true}) private picker!: ElementRef<HTMLDialogElement>;
  @ViewChild('query', {static:true}) private query!: ElementRef<HTMLInputElement>;

  readonly openTabs = signal<WorkspaceTab[]>([]);
  readonly activeRoute = signal('');
  readonly matches = signal<SearchResult[]>([]);
  compact = false;
  workspacesOnly = false;
  highlighted = 0;

  constructor(private readonly router: Router) {
    try {
      const value = localStorage.getItem(sidebarPref);
      if (value !== null) this.preferredCompact = value === 'true';
    } catch { /* Browser storage is optional. */ }
    this.onResize();
    this.subscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => this.ensureTab(event.urlAfterRedirects));
    this.ensureTab(this.router.url);
  }

  get inEditor(): boolean { return this.activeRoute().startsWith('/model-builder/'); }

  @HostListener('window:resize')
  onResize(): void {
    this.compact = this.preferredCompact ?? window.innerWidth < 1300;
  }

  toggleSidebar(): void {
    this.preferredCompact = this.compact = !this.compact;
    try { localStorage.setItem(sidebarPref, String(this.compact)); } catch { /* Session only. */ }
  }

  urlFor(item: NavItem): UrlTree | string {
    return this.openTabs().find(tab => tab.route === item.route)?.url ?? item.route;
  }

  closeTab(tab: WorkspaceTab): void {
    const current = this.openTabs();
    if (current.length <= 1) return;
    const remaining = current.filter(t => t.route !== tab.route);
    if (this.activeRoute() !== tab.route) {
      this.openTabs.set(remaining);
      return;
    }
    const previous = remaining[Math.max(0, current.indexOf(tab) - 1)];
    void this.router.navigateByUrl(previous.url).then(done => {
      if (done) this.openTabs.update(tabs => tabs.filter(t => t.route !== tab.route));
    });
  }

  private ensureTab(url: string): void {
    const tree = this.router.parseUrl(url);
    const path = '/' + (tree.root.children['primary']?.segments ?? []).map(s => s.path).join('/');
    const page = this.pages.find(item => item.route === path);
    if (!page) return;
    this.activeRoute.set(path);
    this.openTabs.update(tabs => tabs.some(tab => tab.route === path)
      ? tabs.map(tab => tab.route === path ? { ...page, url: tree } : tab)
      : [...tabs, { ...page, url: tree }]);
    cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = requestAnimationFrame(() => {
      this.tabs.nativeElement.querySelector('.active')?.scrollIntoView({block:'nearest', inline:'nearest'});
    });
    this.picker?.nativeElement.close();
  }

  command(action: 'save' | 'import' | 'export'): void {
    if (this.inEditor) window.dispatchEvent(new CustomEvent('nexus-command', {detail: action}));
  }

  @HostListener('window:keydown', ['$event'])
  shortcut(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.defaultPrevented) return;
    if (event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openPicker();
    } else if (event.key.toLowerCase() === 's' && this.inEditor && !this.picker.nativeElement.open) {
      event.preventDefault();
      this.command('save');
    }
  }

  async openPicker(workspacesOnly = false): Promise<void> {
    this.workspacesOnly = workspacesOnly;
    this.query.nativeElement.value = '';
    this.searchItems = this.navigation.flatMap(group => group.items.map(page => ({
      name: page.label,
      icon: page.icon,
      description: group.label,
      select: () => void this.router.navigateByUrl(this.urlFor(page))
    })));
    if (!workspacesOnly && this.inEditor) {
      const add = (items: SearchResult[]) => this.searchItems.push(...items);
      window.dispatchEvent(new CustomEvent('nexus-search', { detail: add }));
    }
    this.filterResults();
    this.picker.nativeElement.showModal();
    this.query.nativeElement.focus();
    if (workspacesOnly) return;
    const target = this.searchItems;
    const { CATALOG } = await import('./features/knowledge/catalog');
    if (!this.picker.nativeElement.open || this.searchItems !== target) return;
    target.push(...CATALOG.map(entry => ({
      name: entry.name, icon: 'classes',
      description: entry.kbClass + ' · ' + entry.groupLabel,
      select: () => void this.router.navigate(['/knowledge-base'], { queryParams: { classId: entry.kbClass } })
    })));
    this.filterResults();
  }

  filterResults(): void {
    const normalize = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
    const term = normalize(this.query.nativeElement.value);
    this.highlighted = 0;
    this.matches.set(this.searchItems.filter(item => normalize(item.name + item.description).includes(term)));
    const pane = this.picker.nativeElement.querySelector('.results');
    if (pane) pane.scrollTop = 0;
  }

  navigateResults(event: KeyboardEvent): void {
    const list = this.matches();
    if (!list.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Enter') {
      this.pick(list[this.highlighted]);
      return;
    }
    this.highlighted = (this.highlighted + (event.key === 'ArrowUp' ? -1 : 1) + list.length) % list.length;
    this.picker.nativeElement.querySelector('#result-' + this.highlighted)?.scrollIntoView({block:'nearest'});
  }

  pick(item: SearchResult): void {
    this.picker.nativeElement.close();
    item.select();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    cancelAnimationFrame(this.scrollFrame);
  }
}
