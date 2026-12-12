import * as go from 'gojs';
import { testColor } from './pid-tester';

export interface ApprovedPidSymbolOptions { palette?: boolean; }
export interface PortSpec { id: string; spot: go.Spot; from: boolean; to: boolean; stroke?: string; }
interface PictureSymbolSpec { category: string; source: string; width: number; height: number; rotatable?: boolean; ports: PortSpec[]; }

const hydraulic = '#1647ff';
const electrical = '#0f172a';
const control = '#7c3aed';
const gray = '#334155';
const axialPorts = (height: number, inset=0.04): PortSpec[] => [
  { id: 'IN', spot: new go.Spot(inset, height), from: false, to: true },
  { id: 'OUT', spot: new go.Spot(1-inset, height), from: true, to: false }
];
const inlinePorts = axialPorts(0.5);

const specs: PictureSymbolSpec[] = [
  {
    category: 'Motor Pump', source: './pid/motor-pump.svg', width: 100, height: 80,
    ports: [
      { id: 'IN', spot: new go.Spot(0, 0.675), from: false, to: true },
      { id: 'OUT', spot: new go.Spot(1, 0.675), from: true, to: false },
      { id: 'PWR', spot: new go.Spot(0.5, 0.01), from: false, to: true, stroke: electrical },
      { id: 'CTRL', spot: new go.Spot(0.74, 0.18), from: false, to: true, stroke: control }
    ]
  },
  { category: 'Check Valve', source: './pid/check-valve.svg', width: 100, height: 60, rotatable: true, ports: inlinePorts },
  { category: 'Reheater', source: './pid/reheater.svg', width: 110, height: 60, rotatable: true, ports: inlinePorts },
  { category: 'KD', source: './pid/kd.svg', width: 100, height: 50, rotatable: true, ports: inlinePorts },
  { category: 'Relief Valve', source: './pid/relief-valve.svg', width: 70, height: 100, rotatable: true, ports: [
    { id: 'IN', spot: new go.Spot(0.5, 0.96), from: false, to: true },
    { id: 'OUT', spot: new go.Spot(0.96, 75 / 110), from: true, to: false }
  ]},
  { category: 'Reservoir', source: './pid/reservoir.svg', width: 110, height: 80, ports: [
    { id: 'IN', spot: new go.Spot(0.1333, 0.5), from: false, to: true },
    { id: 'OUT', spot: new go.Spot(0.8667, 0.5), from: true, to: false }
  ]},
  { category: 'Diaphragm', source: './pid/diaphragm.svg', width: 110, height: 60, rotatable: true, ports: inlinePorts },
  { category: 'Manual Valve', source: './pid/manual-valve.svg', width: 100, height: 90, rotatable: true, ports: axialPorts(58 / 90) },
  { category: 'Tester', source: './pid/tester.svg', width: 90, height: 60, ports: [{ id: 'TEST', spot: new go.Spot(0.36, 0.85), from: false, to: true, stroke: testColor }] },
  { category: 'Hydraulic Node / Junction', source: './reliability/node.svg?v=1', width: 100, height: 70, ports: [
    { id: 'LEFT', spot: go.Spot.Left, from: true, to: true },
    { id: 'RIGHT', spot: go.Spot.Right, from: true, to: true },
    { id: 'TOP', spot: go.Spot.Top, from: true, to: true },
    { id: 'BOTTOM', spot: go.Spot.Bottom, from: true, to: true }
  ]},
  { category: 'Hydraulic Target / Sink', source: './reliability/target.svg?v=1', width: 100, height: 70, ports: [{ id: 'IN', spot: go.Spot.Left, from: false, to: true }] },
  { category: 'Flag', source: './reliability/flag.svg?v=1', width: 80, height: 80, ports: [{ id: 'COND', spot: go.Spot.Right, from: true, to: false, stroke: control }] },
  { category: 'Boundary', source: './reliability/boundary.svg?v=1', width: 70, height: 100, ports: [
    { id: 'IN', spot: go.Spot.Left, from: true, to: true },
    { id: 'OUT', spot: go.Spot.Right, from: true, to: true }
  ]},
  { category: 'Off-page Connector', source: './reliability/off-page.svg?v=1', width: 100, height: 70, ports: [
    { id: 'IN', spot: go.Spot.Left, from: true, to: true },
    { id: 'OUT', spot: go.Spot.Right, from: true, to: true }
  ]},
  { category: 'Function Point', source: './reliability/function-point.svg?v=1', width: 80, height: 80, ports: [
    { id: 'IN', spot: go.Spot.Left, from: false, to: true },
    { id: 'TEST', spot: go.Spot.Right, from: true, to: false, stroke: testColor }
  ]},
  { category: 'Filter', source: './pid/filter.svg', width: 105, height: 80, rotatable: true, ports: axialPorts(42 / 80) },
  { category: 'FIP', source: './pid/fip.svg', width: 70, height: 90, rotatable: true, ports: [
    { id: 'PROC', spot: new go.Spot(0.5, 82 / 90), from: false, to: true },
    { id: 'SIG', spot: new go.Spot(0.72, 0.63), from: true, to: false, stroke: control }
  ]},
  { category: 'Transfer', source: './pid/transfer.svg', width: 110, height: 55, rotatable: true, ports: [{ id: 'BND', spot: new go.Spot(0.1000, 0.5), from: true, to: true }] },
  { category: 'Source', source: './pid/source.svg', width: 90, height: 60, ports: [{ id: 'OUT', spot: new go.Spot(0.9000, 0.5), from: true, to: false }] },
  { category: 'Motorized Valve', source: './pid/motorized-valve.svg', width: 90, height: 100, rotatable: true, ports: [
    { id: 'IN', spot: new go.Spot(0.04, 0.705), from: false, to: true },
    { id: 'OUT', spot: new go.Spot(0.96, 0.705), from: true, to: false },
    { id: 'PWR', spot: new go.Spot(0.30, 0), from: false, to: true, stroke: electrical },
    { id: 'CTRL', spot: new go.Spot(0.70, 0), from: false, to: true, stroke: control }
  ]},
  { category: 'Electrical Supply Panel', source: './pid/electrical-supply-panel.svg', width: 90, height: 80, ports: [{ id: 'PWR', spot: go.Spot.Right, from: true, to: false, stroke: electrical }] },
  { category: 'I&C', source: './pid/ic.svg', width: 110, height: 80, ports: [
    { id: 'SIG_IN', spot: go.Spot.Left, from: false, to: true, stroke: control },
    { id: 'SIG_OUT', spot: go.Spot.Right, from: true, to: false, stroke: control },
    { id: 'SENSOR_A', spot: new go.Spot(0.25, 0), from: false, to: true, stroke: control },
    { id: 'SENSOR_B', spot: new go.Spot(0.75, 0), from: false, to: true, stroke: control }
  ]},
  { category: 'Maintenance', source: './pid/maintenance.svg?v=4', width: 90, height: 90, ports: [{ id: 'REF', spot: go.Spot.Right, from: true, to: true, stroke: gray }] },
  { category: 'Tank', source: './pid/tank.svg', width: 80, height: 110, ports: [
    { id: 'IN', spot: new go.Spot(0.2250, 0.5), from: false, to: true },
    { id: 'OUT', spot: new go.Spot(0.7750, 0.5), from: true, to: false }
  ]},
  { category: 'Hydraulic Link', source: './pid/hydraulic-link.svg', width: 120, height: 20, rotatable: true, ports: [
    { id: 'A', spot: go.Spot.Left, from: true, to: true },
    { id: 'B', spot: go.Spot.Right, from: true, to: true }
  ]},
  { category: 'Test Link', source: './pid/test-link.svg', width: 120, height: 20, rotatable: true, ports: [
    { id: 'A', spot: go.Spot.Left, from: true, to: true, stroke: gray },
    { id: 'B', spot: go.Spot.Right, from: true, to: true, stroke: gray }
  ]}
];

export function hydraulicPortsFor(category: string): readonly PortSpec[] {
  return specs.find(symbol => symbol.category === category)?.ports ?? [];
}

/**
 * Hydraulic canvas rendering uses fixed GoJS display boxes, matching the
 * Electrical / HVAC / I&C workspaces. The SVG masters remain unchanged; only
 * their presentation size is normalized so all domains have comparable visual
 * weight and readable captions.
 */
export function installApprovedPidSymbols(target: go.Diagram | go.Palette, options: ApprovedPidSymbolOptions = {}): void {
  const $ = go.GraphObject.make;
  const palette = options.palette ?? false;


  const setPortsVisible = (node: go.Node | null, visible: boolean): void => {
    if (!node || palette) return;
    node.ports.each(p => { p.opacity = visible ? 1 : 0; });
  };

  const normal = (spot: go.Spot): go.Spot => {
    const horizontal = spot.x < 0.5 ? go.Spot.Left : go.Spot.Right;
    const vertical = spot.y < 0.5 ? go.Spot.Top : go.Spot.Bottom;
    return Math.abs(spot.x - 0.5) > Math.abs(spot.y - 0.5) ? horizontal : vertical;
  };

  const makePort = (spec: PortSpec): go.Shape => $(go.Shape, 'Circle', {
    // End the pipe at the actual ink of the SVG, not at the outside
    // of an invisible 8px drag handle.
    alignment: spec.spot,
    alignmentFocus: normal(spec.spot),
    width: palette ? 3 : 8,
    height: palette ? 3 : 8,
    fill: '#ffffff',
    stroke: spec.stroke ?? hydraulic,
    strokeWidth: palette ? 0.9 : 1.25,
    opacity: 0,
    portId: spec.id,
    fromLinkable: !palette && spec.from,
    toLinkable: !palette && spec.to,
    fromSpot: normal(spec.spot),
    toSpot: normal(spec.spot),
    fromEndSegmentLength: 8,
    toEndSegmentLength: 8,
    toolTip: $('ToolTip', $(go.TextBlock, {
      text: spec.id + ' · ' + (spec.from && spec.to ? 'In / out' : spec.from ? 'Output' : 'Input'),
      margin: 4, font: '12px Inter, sans-serif'
    })),
    cursor: palette ? 'grab' : 'crosshair'
  });

  const makeCaption = (): go.TextBlock => $(go.TextBlock, {
    background: '#ffffff',
    margin: new go.Margin(palette ? 1 : 4, 0, 0, 0),
    font: `600 ${palette ? 10 : 11}px Inter, sans-serif`,
    stroke: '#172033',
    textAlign: 'center',
    editable: !palette,
    maxSize: new go.Size(palette ? 112 : 145, NaN),
    wrap: go.Wrap.Fit
  }, palette ? new go.Binding('text', 'type') : new go.Binding('text', 'name').makeTwoWay());

  const displaySizeFor = (category: string): go.Size => {
    // Palette sizing remains independent from editor sizing.
    if (palette) {
      switch (category) {
        case 'Motor Pump': return new go.Size(40, 32);
        case 'Check Valve': return new go.Size(34, 20);
        case 'Reheater': return new go.Size(38, 21);
        case 'KD': return new go.Size(34, 17);
        case 'Relief Valve': return new go.Size(24, 34);
        case 'Reservoir': return new go.Size(38, 28);
        case 'Diaphragm': return new go.Size(37, 20);
        case 'Manual Valve': return new go.Size(28, 32);
        case 'Tester': return new go.Size(32, 21);
        case 'Hydraulic Node / Junction': return new go.Size(30, 20);
        case 'Hydraulic Target / Sink': return new go.Size(32, 24);
        case 'Flag': return new go.Size(28, 28);
        case 'Boundary': return new go.Size(24, 34);
        case 'Off-page Connector': return new go.Size(34, 24);
        case 'Function Point': return new go.Size(30, 30);
        case 'Filter': return new go.Size(32, 28);
        case 'FIP': return new go.Size(25, 32);
        case 'Transfer': return new go.Size(38, 20);
        case 'Source': return new go.Size(32, 21);
        case 'Motorized Valve': return new go.Size(30, 34);
        case 'Electrical Supply Panel': return new go.Size(32, 28);
        case 'I&C': return new go.Size(38, 28);
        case 'Maintenance': return new go.Size(30, 30);
        case 'Tank': return new go.Size(28, 37);
        case 'Hydraulic Link':
        case 'Test Link': return new go.Size(42, 14);
        default: return new go.Size(33, 24);
      }
    }

    // Editor hierarchy: major equipment stays dominant; inline isolation and
    // protection components are deliberately smaller and lighter.
    switch (category) {
      case 'Motor Pump': return new go.Size(76, 61);
      case 'Check Valve': return new go.Size(42, 25);
      case 'Reheater': return new go.Size(78, 45.5);
      case 'KD': return new go.Size(44, 24.2);
      case 'Relief Valve': return new go.Size(32, 47);
      case 'Reservoir': return new go.Size(82, 60);
      case 'Diaphragm': return new go.Size(52, 29);
      case 'Manual Valve': return new go.Size(40, 36);
      case 'Tester': return new go.Size(60, 45);
      case 'Hydraulic Node / Junction': return new go.Size(36, 24);
      case 'Hydraulic Target / Sink': return new go.Size(48, 34);
      case 'Flag': return new go.Size(38, 38);
      case 'Boundary': return new go.Size(30, 50);
      case 'Off-page Connector': return new go.Size(50, 34);
      case 'Function Point': return new go.Size(40, 40);
      case 'Filter': return new go.Size(42, 32);
      case 'FIP': return new go.Size(40, 45);
      case 'Transfer': return new go.Size(60, 30);
      case 'Source': return new go.Size(50, 36.1);
      case 'Motorized Valve': return new go.Size(40, 44.8);
      case 'Electrical Supply Panel': return new go.Size(48, 42);
      case 'I&C': return new go.Size(58, 42);
      case 'Maintenance': return new go.Size(42, 42);
      case 'Tank': return new go.Size(48, 70.8);
      case 'Hydraulic Link':
      case 'Test Link': return new go.Size(68, 11);
      default: return new go.Size(50, 36);
    }
  };

  // The node location is anchored on the actual hydraulic process axis rather
  // than the geometric centre of the symbol. This guarantees that pump, MOV,
  // valves, filter and exchangers all connect to the exact same horizontal line.
  const processPortFraction = (category: string): number => {
    if (category === 'Motor Pump') return 0.675;
    if (category === 'Motorized Valve') return 0.705;
    if (category === 'Manual Valve') return 58 / 90;
    if (category === 'Filter') return 42 / 80;
    return 0.5;
  };

  const addPictureSymbol = (spec: PictureSymbolSpec): void => {
    const pictureSize = displaySizeFor(spec.category);
    const panel = $(go.Panel, 'Spot', {
      name: 'SYMBOL_PANEL'
    });
    panel.add($(go.Picture, spec.source, {
      desiredSize: pictureSize,
      maxSize: pictureSize,
      imageStretch: go.ImageStretch.Uniform,
      imageAlignment: go.Spot.Center,
      alignment: go.Spot.Center
    }));
    if (spec.category === 'Tester' && !palette) {
      panel.add($(go.TextBlock, 'Q', {
        alignment: new go.Spot(0.5, 0.42), font: '700 14px Inter, sans-serif',
        stroke: testColor, pickable: false
      }));
    }
    for (const p of spec.ports) panel.add(makePort(p));
    panel.add($(go.Shape, 'Circle', {
      name: 'PROCESS_ANCHOR',
      alignment: new go.Spot(0.5, processPortFraction(spec.category)),
      width: 1,
      height: 1,
      fill: null,
      stroke: null,
      opacity: 0,
      pickable: false
    }));

    const caption = makeCaption();
    const labelAbove = !palette && (spec.category === 'Tester' || spec.category === 'FIP');
    if (labelAbove) caption.margin = new go.Margin(0, 0, 4, 0);
    const node = $(go.Node, 'Vertical', {
      locationObjectName: palette ? 'SYMBOL_PANEL' : 'PROCESS_ANCHOR',
      locationSpot: go.Spot.Center,
      selectionAdorned: true,
      resizable: false,
      rotatable: !palette && (spec.rotatable ?? false),
      cursor: palette ? 'grab' : 'move',
      selectionChanged: (part: go.Part) => setPortsVisible(part as go.Node, part.isSelected),
      mouseEnter: (_e: go.InputEvent, obj: go.GraphObject) => setPortsVisible(obj.part as go.Node, true),
      mouseLeave: (_e: go.InputEvent, obj: go.GraphObject) => {
        const n = obj.part as go.Node;
        setPortsVisible(n, n.isSelected);
      }
    }, new go.Binding("location", "loc", go.Point.parse).makeTwoWay(go.Point.stringify),
      new go.Binding("angle", "angle").makeTwoWay(), labelAbove ? caption : panel, labelAbove ? panel : caption);

    target.nodeTemplateMap.add(spec.category, node);
  };

  specs.forEach(addPictureSymbol);
}
