import { afterNextRender, Component, ElementRef, Injector, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../icon';
import { SymbolThumbnailComponent } from './symbol-thumbnail.component';
import { CATALOG, DOMAIN_NAMES, Entry, getProfile, portsForClass, Profile } from './catalog';

type Tab = 'General' | 'Symbol' | 'Ports' | 'Parameters' | 'Failure modes' | 'Rules' | 'Test' | 'Usage' | 'History';
type RecordView = Profile & { title: string; description: string };
type Revision = { record: RecordView; saved: string; note: string };
type Usage = {systemId: string; domain: string; key: string | number; name: string};
const normalize = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

@Component({
  selector: 'app-knowledge',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconComponent, SymbolThumbnailComponent],
  templateUrl: './knowledge.component.html',
  styleUrl: './knowledge.component.scss'
})
export class KnowledgeComponent implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly rulesPage = this.route.snapshot.data['workspace'] === 'rules';
  readonly tabs: Tab[] = this.rulesPage ? ['Rules','Failure modes','Test','History']
    : ['General','Symbol','Ports','Parameters','Failure modes','Rules','Usage','History'];
  readonly names = DOMAIN_NAMES;
  readonly domains = Object.keys(this.names);
  readonly items = CATALOG.map(entry => ({entry, profile:getProfile(entry.kbClass)}));
  readonly counts = Object.fromEntries(this.domains.map(k => [k, CATALOG.filter(c => c.domain === k).length]));
  readonly usages = this.readUsages();
  query = '';
  domain = '';
  family = '';
  filter = '';
  tab: Tab = this.tabs[0];
  selected = CATALOG[0];
  record!: RecordView;
  draft = false;
  showDetail = false;
  notice = '';
  history: Revision[] = [];
  activeRevision = 0;
  testOp = 'AND';
  testN = 3;
  testK = 2;
  testInputs: boolean[] = [true, true, false];
  rotation = 0;
  missing = '';

  private params = this.route.queryParamMap.subscribe(map => {
    const id = map.get('classId');
    const chosen = CATALOG.find(c => c.kbClass === id);
    this.missing = id && !chosen ? id : '';
    if (!this.list.some(row => row.entry === chosen)) this.resetFilters();
    const requested = map.get('domain');
    if (requested && this.domains.includes(requested) && (!chosen || requested === chosen.domain)) this.domain = requested;
    this.open(chosen ?? (this.domain ? this.list[0]?.entry : undefined) ?? CATALOG.find(c => c.kbClass === (this.rulesPage ? 'IC.VOTING_LOGIC' : 'HYDRAULIC.MOTOR_PUMP')) ?? CATALOG[0]);
    this.showDetail = !!chosen;
    this.revealSelection();
  });

  ngOnDestroy(): void { this.params.unsubscribe(); }

  get families() {
    return [...new Set(CATALOG.filter(c => !this.domain || c.domain === this.domain).map(c => c.groupLabel))].sort();
  }

  get list() {
    const q = normalize(this.query);
    return this.items.filter(({entry:e,profile:p}) => {
      if (this.domain && e.domain !== this.domain || this.family && e.groupLabel !== this.family) return false;
      if (this.filter === 'with' && !p.modes.length && !p.rules.length) return false;
      if (this.filter === 'without' && p.rules.length) return false;
      if (this.filter === 'common' && !e.reliabilityRole) return false;
      if (this.filter === 'support' && !e.kbClass.startsWith('SUPPORT.')) return false;
      if (this.filter === 'used' && !this.usages.has(e.kbClass)) return false;
      const keywords = e.kbClass === 'IC.VOTING_LOGIC' ? 'vote 2oo3' : e.kbClass === 'HYDRAULIC.MOTOR_PUMP' ? 'pompe' : '';
      return !q || normalize([e.kbClass,e.name,e.category,e.description,e.reliabilityRole,keywords,...p.modes.map(m=>m.code)].join(' ')).includes(q);
    });
  }

  private readUsages() {
    const usages = new Map<string, Usage[]>();
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith('nexus.v1.')) continue;
        try {
          const doc = JSON.parse(localStorage.getItem(key) || '{}');
          if (!Array.isArray(doc.nodes) || !Object.hasOwn(DOMAIN_NAMES,doc.domain)) continue;
          for (const node of doc.nodes) {
            const id = node.kbClass ?? CATALOG.find(c => c.domain === doc.domain && c.category === node.category)?.kbClass;
            if (!id) continue;
            const rows = usages.get(id) ?? [];
            rows.push({systemId:doc.systemId,domain:doc.domain,name:node.name,key:node.key});
            usages.set(id,rows);
          }
        } catch { /* Skip a damaged model without hiding other usages. */ }
      }
    } catch { /* Storage is optional for reading the built-in catalog. */ }
    return usages;
  }

  resetFilters() { this.query = this.domain = this.family = this.filter = ''; }
  chooseDomain(value: string) {
    this.resetFilters();
    this.domain = value;
    this.showDetail = false;
    void this.router.navigate([], {
      relativeTo: this.route, queryParamsHandling: 'merge',
      queryParams: {classId: null, domain: value || null}
    });
  }

  showList() {
    this.showDetail = false;
    this.revealSelection();
  }

  private revealSelection() {
    afterNextRender(() => {
      this.host.nativeElement.querySelector('.entries .entry.chosen')?.scrollIntoView({block:'nearest'});
    }, {injector:this.injector});
  }

  select(entry: Entry) {
    if (entry === this.selected && !this.missing && this.route.snapshot.queryParamMap.get('classId') === entry.kbClass) { this.showDetail = true; return; }
    void this.router.navigate([], {relativeTo:this.route, queryParams:{classId:entry.kbClass, domain:this.domain || null},queryParamsHandling:'merge'});
  }

  private get key() { return 'nexus.kb.preview.' + this.selected.kbClass; }
  private builtIn(): RecordView {
    return {...getProfile(this.selected.kbClass), title:this.selected.name, description:this.selected.description};
  }

  open(entry: Entry) {
    this.selected = entry;
    this.notice = '';
    this.tab = this.tabs[0];
    this.rotation = 0;
    this.history = [];
    this.activeRevision = 0;
    this.record = this.builtIn();
    this.draft = false;
    try {
      const versions = JSON.parse(localStorage.getItem(this.key) ?? '[]');
      if (Array.isArray(versions)) this.history = versions;
      const draft = localStorage.getItem(this.key + '.draft');
      if (draft) { this.record = JSON.parse(draft); this.draft = true; }
    } catch { this.notice = 'Local data unavailable. Built-in class shown.'; }
    this.testOp = entry.kbClass === 'IC.VOTING_LOGIC' ? 'AT_LEAST' : entry.kbClass === 'IC.OR_LOGIC' ? 'OR' : 'AND';
    this.testN = Number(this.record.parameters.find(p => p.id === 'n')?.value ?? 3);
    this.testK = Number(this.record.parameters.find(p => p.id === 'k')?.value ?? 2);
    this.testInputs = [true, true, false];
  }

  startDraft() {
    this.draft = true;
    if (this.tab === 'History') this.tab = this.tabs[0];
    this.save();
  }

  save() {
    if (!this.draft) return;
    try {
      localStorage.setItem(this.key + '.draft', JSON.stringify(this.record));
      this.notice = 'Draft saved in this browser. Live diagrams are unchanged.';
    } catch { this.notice = 'Save failed. Check browser storage before leaving.'; }
  }

  restore(version: number) {
    if (this.draft && !confirm('Discard this local draft and view the selected version?')) return;
    try { localStorage.removeItem(this.key + '.draft'); }
    catch { this.notice = 'Unable to remove the draft.'; return; }
    this.record = version ? structuredClone(this.history[version - 1].record) : this.builtIn();
    this.draft = false;
    this.activeRevision = version;
    this.tab = this.tabs[0];
    this.notice = '';
  }

  get issues(): string[] {
    const r = this.record;
    const issues: string[] = [];
    if (!r.title.trim()) issues.push('Name required');
    for (const [label, ids] of [
      ['port', r.ports.map(p => p.id)], ['mode', r.modes.map(m => m.code)],
      ['parameter', r.parameters.map(p=>p.id)], ['rule', r.rules.map(p=>p.id)]
    ] as const) {
      if (new Set(ids).size !== ids.length || ids.some(id => !id.trim())) issues.push('Missing or duplicate ' + label + ' ID');
    }
    if (r.ports.some(p => !p.service.trim())) issues.push('Specify all port services');
    if (r.rules.some(p => !p.name.trim() || !p.condition.trim() || !p.result.trim())) issues.push('Complete all rule fields');
    if (r.modes.some(p => !p.name.trim())) issues.push('Name all failure modes');
    if (this.isGate) {
      const n = Number(r.parameters.find(p => p.id === 'n')?.value);
      const k = this.selected.kbClass === 'IC.VOTING_LOGIC' ? Number(r.parameters.find(p=>p.id === 'k')?.value) : 1;
      if (!Number.isInteger(n) || !Number.isInteger(k) || k < 1 || k > n || n > 32) issues.push('Use integers 1 ≤ k ≤ n ≤ 32');
      else if (r.ports.filter(p => /^CH\d+$/.test(p.id)).length !== n) issues.push('Rebuild channel ports for n');
    }
    return issues;
  }

  get isGate() {return ['IC.AND_LOGIC','IC.OR_LOGIC','IC.VOTING_LOGIC'].includes(this.selected.kbClass);}
  rebuild() {
    const n = Number(this.record.parameters.find(p => p.id === 'n')?.value);
    if (!Number.isInteger(n) || n < 1 || n > 32) { this.notice = 'Choose an integer n from 1 to 32.'; return; }
    const kept = this.record.ports;
    this.record.ports = portsForClass(this.selected,n).map(p=>({...p,service:kept.find(q=>q.id===p.id)?.service??p.service}));
    this.testN = n;
    this.testK = Number(this.record.parameters.find(p => p.id === 'k')?.value ?? 1);
    this.save();
  }

  freeze() {
    if (this.issues.length) { this.notice = this.issues.join(' · '); return; }
    const note = prompt('Describe this local snapshot. It does not publish to the project or change the diagrams.');
    if (!note?.trim()) return;
    const history = [...this.history,{record:structuredClone(this.record), saved:new Date().toISOString(), note}];
    try {
      localStorage.setItem(this.key, JSON.stringify(history));
      localStorage.removeItem(this.key+'.draft');
      this.history = history;
      this.activeRevision = history.length;
      this.draft = false;
      this.notice = 'Local snapshot created. Not approved for analysis.';
      this.tab = 'History';
    } catch { this.notice = 'Snapshot failed. Your previous local draft was kept.'; }
  }

  diff(record: RecordView) {
    const baseline = this.builtIn();
    return (Object.keys(baseline) as (keyof RecordView)[])
      .filter(field => JSON.stringify(record[field]) !== JSON.stringify(baseline[field])).join(', ') || 'No changes';
  }

  get validTest() {
    return Number.isInteger(this.testN) && this.testN > 0 && this.testN <= 32 &&
      (this.testOp !== 'AT_LEAST' || (Number.isInteger(this.testK) && this.testK > 0 && this.testK <= this.testN));
  }
  get channels() {return this.validTest ? Array.from({length:this.testN},(_,i)=>i) : [];}
  get threshold() {return this.testOp === 'AND' ? this.testN : this.testOp === 'OR' ? 1 : this.testK;}
  get passed() {return this.channels.filter(i => this.testInputs[i]).length >= this.threshold;}
  get table() {
    if (!this.validTest || this.testN > 5) return [];
    return Array.from({length: 2**this.testN}, (_,i) => {
      const bits = i.toString(2).padStart(this.testN,'0');
      return {bits, ok:bits.split('1').length - 1 >= this.threshold};
    });
  }
}
