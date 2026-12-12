import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import * as go from 'gojs';
import { IconComponent } from '../../icon';
import {
  createModelBuilderDiagram,
  ModelDomain,
  ElectricalSystemId,
  HvacSystemId,
  HydraulicSystemId
} from '../../gojs/model-builder/model-builder-diagram';
import { createIcDiagram, IcSystemId } from '../../gojs/model-builder/ic-diagram';
import { logicPorts } from '../../gojs/model-builder/ic-symbols';
import { attachTester } from '../../gojs/model-builder/pid-tester';
import { CATALOG, DOMAIN_NAMES, Entry, getProfile, portsForClass } from '../knowledge/catalog';
import { LibraryComponent } from './library.component';
import { EngineeringSystem, SYSTEMS } from './systems';
import { checkDiagram, connectionError, Finding } from './checks';
import { allDrawings, Drawing, identify, parseDrawing, snapshot, storageKey } from './drawing';

type Drawer = 'Systems' | 'Components' | 'Connections' | 'Diagnostics';
type Panel = 'Properties' | 'Ports' | 'Failures' | 'Rules';
const tap = 'Test Tap';
const isTester = (node: go.Node | null) => node?.data.reliabilityRole === 'TESTER';
const lastSystem = new Map<string, string>();

@Component({
  selector: 'app-model-builder',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconComponent, LibraryComponent],
  templateUrl: './model-builder.component.html',
  styleUrl: './model-builder.component.scss'
})
export class ModelBuilderComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLDivElement>;
  @ViewChild('file', { static: true }) file!: ElementRef<HTMLInputElement>;
  @ViewChild('newDialog', { static: true }) dialog!: ElementRef<HTMLDialogElement>;
  domain: ModelDomain = 'hydraulic';
  titles = DOMAIN_NAMES;
  system = SYSTEMS[0];
  systems: EngineeringSystem[] = [];
  nodes: go.Node[] = [];
  links: go.Link[] = [];
  problems: Finding[] = [];
  checked = false;
  saveState = 'Local example';
  selection = 0;
  node?: go.Node;
  wire?: go.Link;
  entry?: Entry;
  profile = getProfile('');
  draft = { name: '', train: '', rating: '', n: 3, k: 2, state: '' };
  newId = '';
  description = '';
  dialogError = '';
  panel: Panel = 'Properties';
  drawer: Drawer = 'Systems';
  panels: Panel[] = ['Properties', 'Ports', 'Failures', 'Rules'];
  drawers: Drawer[] = ['Systems', 'Components', 'Connections', 'Diagnostics'];
  inspect = false;
  collapsed = false;
  showLibrary = true;
  width = 282;
  height = 185;
  zoom = 100;
  grid = true;
  msg = '';
  notice = '';
  placing?: Entry;
  tester?: go.Node;
  action: '' | 'test' | 'connect' = '';
  origin?: go.Node;
  startPort = '';
  endPort = '';
  target?: go.Node;
  originPorts: string[] = [];
  targetPorts: string[] = [];
  undoable = false;
  redoable = false;
  diagram?: go.Diagram;
  private sub = new Subscription();
  private timer = 0;
  private observer?: ResizeObserver;
  private resize?: { axis: 'x' | 'y'; value: number; start: number };
  private ready = false;
  private blocked = false;
  private updating = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private cd: ChangeDetectorRef
  ) {}

  ngAfterViewInit() {
    this.observer = new ResizeObserver(() => this.diagram?.requestUpdate());
    this.observer.observe(this.canvas.nativeElement);
    this.sub.add(
      this.route.paramMap.subscribe((params) => {
        const domain = params.get('domain');
        if (!domain || !Object.hasOwn(DOMAIN_NAMES, domain)) {
          void this.router.navigateByUrl('/model-builder/hydraulic', { replaceUrl: true });
          return;
        }
        this.dispose();
        this.domain = domain as ModelDomain;
        this.showLibrary = window.innerWidth > 1040;
        this.systems = SYSTEMS.filter((row) => row.domain === domain);
        for (const row of allDrawings().filter((d) => d.domain === domain)) {
          if (!this.systems.some((s) => s.id === row.systemId))
            this.systems.push(this.customSystem(row.systemId, row.description));
        }
        const id = this.route.snapshot.queryParamMap.get('system') || lastSystem.get(domain);
        this.open(this.systems.find((s) => s.id === id) ?? this.systems[0]);
      })
    );
    this.sub.add(
      this.route.queryParamMap.subscribe((params) => {
        const row = this.systems.find((s) => s.id === params.get('system'));
        if (row && row !== this.system) this.open(row);
        const key = params.get('node');
        if (key !== null) {
          const node = this.nodes.find((n) => String(n.key) === key);
          if (node) this.locate(node, true);
        }
      })
    );
  }
  customSystem(id: string, description: string): EngineeringSystem {
    return { domain: this.domain, id, description, creatorId: 'Local', createdAt: '—' };
  }
  private dispose() {
    if (!this.diagram) return;
    if (this.ready && !this.blocked) this.save();
    this.ready = false;
    this.diagram.div = null;
    this.diagram = undefined;
  }
  ngOnDestroy() {
    clearTimeout(this.timer);
    this.sub.unsubscribe();
    this.observer?.disconnect();
    this.dispose();
  }
  chooseSystem(id: string) {
    const row = this.systems.find((s) => s.id === id);
    if (!row) return;
    if (this.system !== row) this.open(row);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { system: id }, replaceUrl: true });
  }
  open(row: EngineeringSystem, imported?: Drawing) {
    this.dispose();
    this.system = row;
    lastSystem.set(this.domain, row.id);
    this.cancel();
    this.notice = '';
    this.blocked = false;
    this.checked = false;
    this.inspect = false;
    this.panel = 'Properties';
    this.drawer = 'Systems';
    this.grid = true;
    const host = this.canvas.nativeElement;
    const d =
      this.domain === 'ic'
        ? createIcDiagram(host, row.id as IcSystemId)
        : createModelBuilderDiagram(
            host,
            this.domain,
            row.id as HydraulicSystemId | ElectricalSystemId | HvacSystemId
          );
    this.diagram = d;
    const model = d.model as go.GraphLinksModel;
    const builtIn = SYSTEMS.includes(row);
    let drawing = imported;
    try {
      const raw = localStorage.getItem(storageKey(this.domain, row.id));
      if (raw && !drawing) drawing = parseDrawing(raw, this.domain);
    } catch {
      this.blocked = true;
      this.message('Cannot open this local draft. Saving disabled to protect the original. Export a copy.');
    }
    this.saveState = this.blocked
      ? 'Save blocked'
      : drawing
        ? 'Saved locally'
        : builtIn
          ? 'Local example'
          : 'New system';
    if (drawing || !builtIn) {
      model.linkDataArray = [];
      model.nodeDataArray = drawing?.nodes ?? [];
      model.linkDataArray = drawing?.links ?? [];
    }
    for (const node of model.nodeDataArray) {
      const entry = CATALOG.find((e) => e.domain === this.domain && e.category === node['category']);
      if (entry) identify(node, entry);
    }
    d.undoManager.clear();
    d.isModified = false;
    d.animationManager.isEnabled = false;
    d.addDiagramListener('InitialLayoutCompleted', () => {
      if (d !== this.diagram) return;
      if (drawing?.position && drawing.scale && !imported) {
        d.scale = drawing.scale;
        d.position = go.Point.parse(drawing.position);
      } else if (d.nodes.count) this.fit();
      this.refresh();
    });
    d.addDiagramListener('ChangedSelection', () => this.syncSelection());
    d.addDiagramListener('ViewportBoundsChanged', () => {
      if (d !== this.diagram) return;
      this.zoom = Math.round(d.scale * 100);
      this.cd.markForCheck();
    });
    d.addDiagramListener('BackgroundSingleClicked', (e) => {
      if (this.placing) this.insert(this.placing, e.diagram.lastInput.documentPoint);
    });
    d.addDiagramListener('ObjectSingleClicked', (e) => this.clickPart(e.subject.part));
    d.addDiagramListener('ObjectDoubleClicked', () => {
      if (!this.action) this.togglePanel('Properties', true);
    });
    d.addModelChangedListener((e) => {
      if (d !== this.diagram || !this.ready || !e.isTransactionFinished || this.updating) return;
      if (!e.model?.isReadOnly && e.object instanceof go.Transaction && !e.object.changes.count) return;
      this.updating = true;
      try {
        this.refresh();
        this.save();
      } finally {
        this.updating = false;
      }
    });
    for (const tool of [d.toolManager.linkingTool, d.toolManager.relinkingTool]) {
      tool.linkValidation = (a, ap, b, bp, link) => {
        if (!a || !ap || !b || !bp) return false;
        const error = connectionError(this.domain, a, ap.portId, b, bp.portId, link);
        if (error) this.message(error);
        return !error;
      };
    }
    for (const event of ['LinkDrawn', 'LinkRelinked'] as const) {
      d.addDiagramListener(event, (e) => {
        const link = e.subject as go.Link;
        if (!link.toNode || !link.fromNode) return;
        const attrs = this.styles(link.fromPortId, link.toPortId, link.toNode);
        for (const [key, value] of Object.entries(attrs)) model.set(link.data, key, value);
      });
    }
    this.ready = true;
    this.refresh();
    if (imported || !builtIn) this.save();
    this.cd.markForCheck();
  }
  refresh() {
    const d = this.diagram;
    if (!d) return;
    this.nodes = [];
    this.links = [];
    d.nodes.each((n) => {
      if (n.category !== tap) this.nodes.push(n);
    });
    d.links.each((l) => this.links.push(l));
    this.undoable = d.commandHandler.canUndo();
    this.redoable = d.commandHandler.canRedo();
    if (this.checked) this.problems = checkDiagram(d, this.domain);
    else this.problems = [];
    this.syncSelection();
  }
  syncSelection() {
    const d = this.diagram;
    if (!d) return;
    this.selection = d.selection.count;
    const part = this.selection === 1 ? d.selection.first() : null;
    this.node = part instanceof go.Node ? part : undefined;
    this.wire = part instanceof go.Link ? part : undefined;
    this.entry = CATALOG.find((e) => e.kbClass === this.node?.data.kbClass);
    this.profile = getProfile(this.entry?.kbClass ?? '');
    if (this.entry) this.profile.ports = portsForClass(this.entry, this.node?.data.n);
    this.revert();
    this.cd.markForCheck();
  }
  revert() {
    const x = this.node?.data;
    this.draft = {
      name: x?.name ?? '',
      train: x?.train ?? '',
      rating: x?.rating ?? this.entry?.rating ?? '',
      n: x?.n ?? 2,
      k: x?.k ?? 2,
      state: x?.state ?? ''
    };
  }
  get logical() {
    return ['AND Logic', 'OR Logic', 'Voting k/N'].includes(this.node?.category ?? '');
  }
  get voting() {
    return this.node?.category === 'Voting k/N';
  }
  apply() {
    const node = this.node,
      d = this.diagram;
    if (!node || !d) return;
    const { name, train, rating, n, k, state } = this.draft;
    if (!name.trim() || this.nodes.some((x) => x !== node && x.data.name === name.trim()))
      return this.message('Enter a unique component tag.');
    if (this.logical) {
      if (!logicPorts(n).length || (this.voting && (!Number.isInteger(k) || k < 1 || k > n)))
        return this.message('Use whole numbers with 1 ≤ K ≤ N ≤ 32.');
      const lost = this.links.filter(
        (l) => l.toNode === node && /^CH/.test(l.toPortId) && Number(l.toPortId.slice(2)) > n
      );
      if (lost.length)
        return this.message(
          'Disconnect ' + lost.map((l) => l.toPortId).join(', ') + ' before removing wired channels.'
        );
    }
    d.model.commit((m) => {
      m.set(node.data, 'name', name.trim());
      m.set(node.data, 'train', train);
      m.set(node.data, 'state', state);
      m.set(node.data, 'rating', rating);
      if (this.logical) {
        if (this.voting) m.set(node.data, 'k', k);
        if (node.data.n !== n) {
          m.set(node.data, 'n', n);
          m.set(node.data, 'channels', logicPorts(n));
        }
      }
    }, 'Edit component');
    this.message('Component updated');
  }
  peers(id: string) {
    return this.links.filter(
      (l) => (l.fromNode === this.node && l.fromPortId === id) || (l.toNode === this.node && l.toPortId === id)
    );
  }
  endpoint(node: go.Node | null) {
    if (node?.category === tap) {
      const pipe = node.labeledLink;
      return 'Pipe ' + (pipe?.fromNode?.data.name ?? '?') + ' → ' + (pipe?.toNode?.data.name ?? '?');
    }
    return node?.data.name ?? '—';
  }
  peerName(link: go.Link) {
    return link.fromNode === this.node ? this.endpoint(link.toNode) : this.endpoint(link.fromNode);
  }
  locate(p: go.Part, inspect = false) {
    this.diagram?.select(p);
    this.diagram?.centerRect(p.actualBounds);
    if (inspect) this.togglePanel('Properties', true);
  }
  togglePanel(tab: Panel, force = false) {
    this.inspect = force || this.panel !== tab || !this.inspect;
    this.panel = tab;
    if (this.inspect && innerWidth < 1390) this.showLibrary = false;
    const selected = this.node ?? this.wire;
    if (this.inspect && selected)
      requestAnimationFrame(() => {
        if (selected.diagram === this.diagram) this.diagram?.scrollToRect(selected.actualBounds);
      });
  }
  toggleLibrary() {
    this.showLibrary = !this.showLibrary;
    if (this.showLibrary && innerWidth < 1390) this.inspect = false;
  }
  tab(t: Drawer) {
    this.collapsed = this.drawer === t ? !this.collapsed : false;
    this.drawer = t;
    if (t === 'Diagnostics') this.validate();
  }
  validate() {
    if (!this.diagram) return;
    this.checked = true;
    this.problems = checkDiagram(this.diagram, this.domain);
    this.drawer = 'Diagnostics';
    this.collapsed = false;
  }
  get errors() {
    return this.problems.filter((x) => x.severity === 'error').length;
  }
  fit() {
    const d = this.diagram;
    if (!d || !d.nodes.count) return;
    d.zoomToFit();
    if (d.scale > 1.3) d.scale = 1.3;
    d.centerRect(d.documentBounds);
  }
  toggleGrid() {
    this.grid = !this.grid;
    if (this.diagram) this.diagram.grid.visible = this.grid;
  }
  scale(factor: number) {
    if (this.diagram) this.diagram.scale *= factor;
  }
  all() {
    this.diagram?.selectCollection(this.nodes);
  }
  clear() {
    this.diagram?.clearSelection();
    this.cancel();
  }
  remove() {
    if (!this.diagram) return;
    this.cancel();
    this.diagram.commandHandler.deleteSelection();
  }
  message(s: string) {
    this.notice = s;
    this.cd.markForCheck();
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.notice = '';
      this.cd.markForCheck();
    }, 4800);
  }

  cancel() {
    this.action = '';
    this.placing = undefined;
    this.tester = undefined;
    this.origin = undefined;
    this.target = undefined;
    this.msg = '';
    this.notice = '';
    if (this.diagram) this.diagram.defaultCursor = '';
  }
  begin(entry: Entry) {
    if (entry.kbClass === 'HYDRAULIC.LINK') return this.connect();
    if (entry.reliabilityRole === 'TEST_LINK') return this.test();
    this.cancel();
    this.placing = entry;
    if (window.innerWidth <= 890) this.showLibrary = false;
    this.msg = 'Place ' + entry.name + ' • Click the canvas or press Enter';
    if (this.diagram) this.diagram.defaultCursor = 'crosshair';
    this.canvas.nativeElement.focus();
  }
  drop(event: DragEvent) {
    event.preventDefault();
    const d = this.diagram;
    const entry = CATALOG.find(
      (x) => x.domain === this.domain && x.kbClass === event.dataTransfer?.getData('text/plain')
    );
    if (!d || !entry) return;
    const box = this.canvas.nativeElement.getBoundingClientRect();
    const point = d.transformViewToDoc(new go.Point(event.clientX - box.left, event.clientY - box.top));
    this.insert(entry, point);
  }
  insert(entry: Entry, p: go.Point) {
    const d = this.diagram;
    if (!d) return;
    if (entry.reliabilityRole === 'TEST_LINK' || entry.kbClass === 'HYDRAULIC.LINK') return this.begin(entry);
    // A tester dropped onto a pipe is placed just above its tap.
    const pipe = this.domain === 'hydraulic' && entry.reliabilityRole === 'TESTER' ? d.findPartAt(p) : null;
    const direct = pipe instanceof go.Link && pipe.data.pidClass === 'pipe';
    if (direct) p = p.copy().offset(8, -100);
    this.cancel();
    const prefix = entry.kbClass.split('.').pop()!.replaceAll('_', '-');
    let i = 1;
    while (this.nodes.some((n) => n.data.name === prefix + '-' + i)) i++;
    const data = {
      key: crypto.randomUUID(),
      name: prefix + '-' + i,
      angle: 0,
      loc: go.Point.stringify(new go.Point(Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10))
    };
    identify(data, entry);
    d.commit(() => {
      d.model.addNodeData(data);
      const inserted = d.findNodeForData(data);
      if (inserted && direct) attachTester(d, inserted, pipe);
    }, 'Place ' + entry.name);
    const node = d.findNodeForData(data);
    if (node) {
      d.select(node);
      if (entry.reliabilityRole === 'TESTER') {
        if (node.linksConnected.count) this.message('Tester attached to pipe');
        else this.test(node);
      } else if (this.logical) this.togglePanel('Properties', true);
    }
    this.refresh();
  }
  test(t?: go.Node) {
    this.cancel();
    this.action = 'test';
    const selected = t ?? (isTester(this.node ?? null) ? this.node : undefined);
    this.tester = selected;
    this.msg = selected
      ? selected.data.name +
        ' • ' +
        (this.domain === 'hydraulic' ? 'Click a process pipe to attach' : 'Choose the observed component')
      : 'Select a tester on the diagram';
    if (!this.nodes.some(isTester)) {
      const entry = CATALOG.find((e) => e.domain === this.domain && e.reliabilityRole === 'TESTER');
      if (entry) this.begin(entry);
    }
  }
  private clickPart(part: go.Part) {
    if (!this.action) return;
    if (this.action === 'test') {
      if (part instanceof go.Node && isTester(part)) {
        this.test(part);
        this.cd.markForCheck();
        return;
      }
      if (!this.tester) return this.message('Choose a tester first.');
      if (this.domain === 'hydraulic') {
        if (!(part instanceof go.Link) || !attachTester(this.diagram!, this.tester, part))
          return this.message('Choose a solid process pipe on the P&ID.');
        this.diagram?.select(this.tester);
        this.cancel();
        this.refresh();
        this.message('Tester attached to pipe');
        return;
      }
      if (part instanceof go.Node) {
        const t = this.tester;
        this.setOrigin(part);
        if (this.origin) this.chooseTarget(t);
      }
    } else if (part instanceof go.Node) {
      if (!this.origin) this.setOrigin(part);
      else this.chooseTarget(part);
    }
    this.cd.markForCheck();
  }
  connect() {
    this.cancel();
    this.action = 'connect';
    this.msg = 'Choose a source component';
    if (this.node && !isTester(this.node)) this.setOrigin(this.node);
  }
  private setOrigin(n: go.Node) {
    const ports = Array.from(n.ports).filter((p) => p.fromLinkable && p.portId);
    if (!ports.length || isTester(n)) return this.message('Choose an output component.');
    this.origin = n;
    this.originPorts = ports.map((p) => p.portId);
    this.startPort = this.originPorts.includes('OUT') ? 'OUT' : this.originPorts[0];
    this.msg = 'Choose the destination';
  }
  private chooseTarget(n: go.Node) {
    if (n === this.origin) return;
    this.targetPorts = Array.from(n.ports)
      .filter((p) => p.toLinkable && p.portId)
      .map((p) => p.portId);
    if (!this.targetPorts.length) return this.message('This component has no input.');
    this.target = n;
    this.endPort =
      this.targetPorts.find((p) => !connectionError(this.domain, this.origin!, this.startPort, n, p, null)) ??
      this.targetPorts[0];
    this.msg = '';
    this.notice = '';
  }
  styles(fp: string, tp: string, to: go.Node) {
    const test = isTester(to);
    const power = tp === 'PWR';
    const control = ['CTRL', 'PROC', 'SIG_IN', 'SENSOR_A', 'SENSOR_B', 'REF'].includes(tp);
    const support = power || control;
    return {
      relation: test ? 'TEST' : support ? 'SUPPORT' : 'PROCESS',
      pidClass: test ? 'test' : this.domain === 'hydraulic' ? (support ? 'instrument' : 'pipe') : undefined,
      kind: power ? 'power' : /^BUS|^NET/.test(fp + tp) ? 'network' : 'process'
    };
  }
  commitLink() {
    const a = this.origin,
      b = this.target,
      d = this.diagram;
    if (!a || !b || !d) return;
    const error = connectionError(this.domain, a, this.startPort, b, this.endPort, null);
    if (error) return this.message(error);
    const data = {
      from: a.key,
      fromPort: this.startPort,
      to: b.key,
      toPort: this.endPort,
      ...this.styles(this.startPort, this.endPort, b)
    };
    d.model.commit((m) => (m as go.GraphLinksModel).addLinkData(data), 'Connect ports');
    this.cancel();
    this.refresh();
  }
  startResize(e: PointerEvent, axis: 'x' | 'y') {
    e.preventDefault();
    this.resize = {
      axis,
      value: axis === 'x' ? this.width : this.height,
      start: axis === 'x' ? e.clientX : e.clientY
    };
  }
  @HostListener('window:pointermove', ['$event'])
  move(e: PointerEvent) {
    if (!this.resize) return;
    const { axis, value, start } = this.resize;
    if (axis === 'x') this.width = Math.min(410, Math.max(240, value + e.clientX - start));
    else this.height = Math.min(innerHeight * 0.47, Math.max(116, value - e.clientY + start));
  }
  @HostListener('window:pointerup')
  @HostListener('window:pointercancel')
  endResize() {
    this.resize = undefined;
  }
  @HostListener('window:keydown', ['$event'])
  key(e: KeyboardEvent) {
    if (e.key === 'Escape') this.cancel();
    if (this.placing && this.diagram && e.key === 'Enter' && e.target === this.canvas.nativeElement) {
      e.preventDefault();
      this.insert(this.placing, this.diagram.viewportBounds.center);
    }
  }
  save(manual = false) {
    if (!this.diagram || this.blocked) return;
    try {
      const data = snapshot(this.diagram, this.system);
      localStorage.setItem(storageKey(this.domain, this.system.id), JSON.stringify(data));
      this.saveState = 'Saved locally';
      if (manual) this.message('Drawing saved in this browser.');
    } catch {
      this.saveState = 'Unsaved';
      this.message('Cannot save in this browser. Export a copy.');
    }
    this.cd.markForCheck();
  }
  @HostListener('window:nexus-command', ['$event'])
  command(e: Event) {
    const action = (e as CustomEvent).detail;
    if (action === 'save') this.save(true);
    if (action === 'import') this.file.nativeElement.click();
    if (action === 'export' && this.diagram) {
      const blob = new Blob([JSON.stringify(snapshot(this.diagram, this.system), null, 2)], {
        type: 'application/json'
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = this.system.id + '.nexus.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  }
  @HostListener('window:nexus-search', ['$event'])
  search(e: Event) {
    (e as CustomEvent).detail([
      ...this.systems.map((s) => ({
        name: s.id,
        description: s.description,
        select: () => this.chooseSystem(s.id)
      })),
      ...this.nodes.map((n) => ({
        name: n.data.name,
        description: n.category + ' · ' + this.system.id,
        select: () => this.locate(n, true)
      }))
    ]);
  }
  async importFile(input: HTMLInputElement) {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    if (f.size > 5000000) return this.message('File too large (5 MB maximum).');
    try {
      const data = parseDrawing(await f.text(), this.domain);
      const base = data.systemId.replace(/[^A-Z0-9_-]/gi, '-').slice(0, 40);
      let id = base;
      for (let i = 1; this.systems.some((s) => s.id === id); i++) id = base + '-COPY-' + i;
      if (
        !window.confirm('Open ' + data.nodes.length + ' items and ' + data.links.length + ' links as ' + id + '?')
      )
        return;
      const row = this.customSystem(id, data.description);
      this.systems.push(row);
      this.open(row, data);
      this.chooseSystem(row.id);
      this.validate();
    } catch {
      this.message('Cannot import this file. Check its format and workspace.');
    }
  }
  showNew() {
    this.dialogError = '';
    this.newId = '';
    this.description = '';
    this.dialog.nativeElement.showModal();
  }
  create() {
    const id = this.newId.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{0,47}$/.test(id) || this.systems.some((s) => s.id === id)) {
      this.dialogError = 'Use a unique ID with letters, digits, hyphens or underscores.';
      return;
    }
    const row = this.customSystem(id, this.description.trim());
    this.dialog.nativeElement.close();
    this.systems.push(row);
    this.chooseSystem(row.id);
  }
}
