import * as go from 'gojs';
import { installHydraulicPidTemplates } from './hydraulic-pid-symbols';
import { installValidatedHydraulicTemplates } from './validated-hydraulic-symbols';
import { installApprovedPidSymbols } from './approved-pid-symbols';
import { installPidTester, testColor } from './pid-tester';
import { installElectricalSymbols } from './electrical-symbols';
import { installHvacSymbols } from './hvac-symbols';

export type ModelDomain = 'hydraulic' | 'electrical' | 'ic' | 'hvac';
export type HydraulicSystemId = 'PTR' | 'RRI' | 'SEC';
export type ElectricalSystemId = 'ELEC-10KV' | 'ELEC-LV' | 'ELEC-DC';
export type HvacSystemId = 'HVAC-SUPPLY' | 'HVAC-EXTRACT' | 'HVAC-SAFETY';

interface DomainNode {
  key: number;
  name: string;
  type: string;
  loc?: string;
  fraction?: number;
  reliabilityRole?: string;
  testCriterion?: string;
  kbClass?: string;
  angle?: number;
}

interface DomainLink {
  from: number;
  to: number;
  fromPort?: string;
  toPort?: string;
  labelKeys?: number[];
  pidClass?: string;
  relation?: string;
}

interface DomainSample {
  nodes: DomainNode[];
  links: DomainLink[];
  accent: string;
}

function pipe(from: number, to: number, toPort = 'IN'): DomainLink {
  return { from, to, fromPort: 'OUT', toPort, pidClass: 'pipe', relation: 'PROCESS' };
}

// The complete examples belong here. Never infer a fixture from component
// names or rewrite user data when InitialLayoutCompleted fires after restore.
const hydraulicSamples: Record<HydraulicSystemId, DomainSample> = {
  PTR: {
    accent: '#1d4ed8',
    nodes: [
      { key: 5, name: 'SFP', type: 'Reservoir', loc: '80 230' },
      { key: 8, name: 'PTR002VB', type: 'Manual Valve', loc: '190 230' },
      { key: 1, name: 'PTR001PO', type: 'Motor Pump', loc: '320 230' },
      { key: 2, name: 'PTR003VB', type: 'Check Valve', loc: '450 230' },
      { key: 3, name: 'PTR004VB', type: 'Motorized Valve', loc: '550 230' },
      { key: 4, name: 'PTR006EX', type: 'Reheater', loc: '690 230' },
      { key: 7, name: 'SFP-RETURN', type: 'Transfer', loc: '870 230' },
      { key: 6, name: 'PTR-FIP', type: 'FIP', loc: '590 100' },
      { key: 9, name: 'PTR-FLOW', type: 'Tester', loc: '795 100',
        kbClass: 'HYDRAULIC.TESTER', reliabilityRole: 'TESTER', testCriterion: 'FLOW_AVAILABLE' },
      { key: 10, name: 'Test tap', type: 'Test Tap', fraction: 0.5 }
    ],
    links: [
      pipe(5, 8), pipe(8, 1), pipe(1, 2), pipe(2, 3), pipe(3, 4),
      { ...pipe(4, 7, 'BND'), labelKeys: [10] },
      { from: 3, to: 6, fromPort: 'OUT', toPort: 'PROC', pidClass: 'instrument', relation: 'SUPPORT' },
      { from: 10, to: 9, fromPort: 'TAP', toPort: 'TEST', pidClass: 'test', relation: 'TEST' }
    ]
  },
  RRI: {
    accent: '#1d4ed8',
    nodes: [
      { key: 5, name: 'RRI-SOURCE', type: 'Tank', loc: '80 210' },
      { key: 1, name: 'RRI009VB', type: 'Manual Valve', loc: '190 210' },
      { key: 2, name: 'RRI001PO', type: 'Motor Pump', loc: '320 210' },
      { key: 7, name: 'RRI-KD', type: 'KD', loc: '450 210' },
      { key: 3, name: 'RRI010VB', type: 'Motorized Valve', loc: '550 210' },
      { key: 4, name: 'RRI001EX', type: 'Reheater', loc: '700 210' },
      { key: 6, name: 'PTR', type: 'Transfer', loc: '840 210' }
    ],
    links: [pipe(5, 1), pipe(1, 2), pipe(2, 7), pipe(7, 3), pipe(3, 4), pipe(4, 6, 'BND')]
  },
  SEC: {
    accent: '#1d4ed8',
    nodes: [
      { key: 5, name: 'ULTIMATE-HS', type: 'Reservoir', loc: '80 210' },
      { key: 1, name: 'SEC001PO', type: 'Motor Pump', loc: '220 210' },
      { key: 2, name: 'SEC003VB', type: 'Check Valve', loc: '360 210' },
      { key: 3, name: 'SEC005VB', type: 'Motorized Valve', loc: '470 210' },
      { key: 7, name: 'SEC-FLT', type: 'Filter', loc: '580 210' },
      { key: 4, name: 'SEC001EX', type: 'Reheater', loc: '720 210' },
      { key: 6, name: 'RRI', type: 'Transfer', loc: '860 210' }
    ],
    links: [pipe(5, 1), pipe(1, 2), pipe(2, 3), pipe(3, 7), pipe(7, 4), pipe(4, 6, 'BND')]
  }
};

const electricalSamples: Record<ElectricalSystemId, DomainSample> = {
  'ELEC-10KV': {
    accent: '#1647ff',
    nodes: [
      { key: 1, name: 'ALT-UNIT', type: 'Unit Generator', loc: '110 145' },
      { key: 2, name: 'CB-LP-01', type: 'LV Breaker', loc: '245 145' },
      { key: 3, name: 'TS-01', type: 'TS Transformer', loc: '380 145' },
      { key: 4, name: 'CB-AST-01', type: 'AST Breaker', loc: '515 145' },
      { key: 5, name: '10KV-A', type: '10 kV Switchboard', loc: '675 145' },
      { key: 6, name: 'GES-A', type: 'Main GES / GES-M / GES-DEC-A', loc: '380 300' }
    ],
    links: [
      { from: 1, to: 2, fromPort: 'OUT', toPort: 'IN' },
      { from: 2, to: 3, fromPort: 'OUT', toPort: 'IN' },
      { from: 3, to: 4, fromPort: 'OUT', toPort: 'IN' },
      { from: 4, to: 5, fromPort: 'OUT', toPort: 'IN' },
      { from: 6, to: 5, fromPort: 'OUT', toPort: 'IN_2' }
    ]
  },
  'ELEC-LV': {
    accent: '#1647ff',
    nodes: [
      { key: 1, name: '10KV-B', type: '10 kV Switchboard', loc: '105 145' },
      { key: 2, name: 'TA-01', type: 'TA Transformer', loc: '250 145' },
      { key: 3, name: 'CB-LP-02', type: 'LV Breaker', loc: '390 145' },
      { key: 4, name: '690V-A', type: '690 V Switchboard', loc: '535 145' },
      { key: 5, name: '400V-A', type: '400 V Switchboard', loc: '680 145' },
      { key: 6, name: 'GES-M-A', type: 'Main GES / GES-M / GES-DEC-A', loc: '390 305' },
      { key: 7, name: 'CONV-LV', type: 'Converter', loc: '585 305' }
    ],
    links: [
      { from: 1, to: 2, fromPort: 'OUT', toPort: 'IN' },
      { from: 2, to: 3, fromPort: 'OUT', toPort: 'IN' },
      { from: 3, to: 4, fromPort: 'OUT', toPort: 'IN' },
      { from: 4, to: 5, fromPort: 'OUT', toPort: 'IN' },
      { from: 6, to: 5, fromPort: 'OUT', toPort: 'IN_2' },
      { from: 4, to: 7, fromPort: 'FEEDER_A', toPort: 'IN' }
    ]
  },
  'ELEC-DC': {
    accent: '#1647ff',
    nodes: [
      { key: 1, name: '400V-B', type: '400 V Switchboard', loc: '105 145' },
      { key: 2, name: 'CHG-220', type: 'Charger / Rectifier', loc: '245 145' },
      { key: 3, name: 'BAT-220', type: 'Battery', loc: '390 260' },
      { key: 4, name: '220VDC-A', type: '220 V DC Switchboard', loc: '430 145' },
      { key: 5, name: 'INV-01', type: 'Inverter', loc: '600 95' },
      { key: 6, name: 'CONV-125', type: 'Converter', loc: '600 210' },
      { key: 7, name: '125VDC-A', type: '125 V DC Switchboard', loc: '750 210' },
      { key: 8, name: 'GES-DEC-B', type: 'GES DEC-B', loc: '245 320' }
    ],
    links: [
      { from: 1, to: 2, fromPort: 'OUT', toPort: 'IN' },
      { from: 2, to: 4, fromPort: 'OUT', toPort: 'IN' },
      { from: 3, to: 4, fromPort: 'DC_OUT', toPort: 'IN_2' },
      { from: 4, to: 5, fromPort: 'FEEDER_A', toPort: 'IN' },
      { from: 4, to: 6, fromPort: 'FEEDER_B', toPort: 'IN' },
      { from: 6, to: 7, fromPort: 'OUT', toPort: 'IN' },
      { from: 8, to: 1, fromPort: 'OUT', toPort: 'IN' }
    ]
  }
};

const hvacSamples: Record<HvacSystemId, DomainSample> = {
  'HVAC-SUPPLY': {
    accent: '#0891b2',
    nodes: [
      { key: 1, name: 'OA-INTAKE', type: 'Air Intake', loc: '90 150' },
      { key: 2, name: 'DMP-SUP-01', type: 'Shutoff Damper', loc: '205 150' },
      { key: 3, name: 'FLT-SUP-01', type: 'Air Filter', loc: '325 150' },
      { key: 4, name: 'HC-SUP-01', type: 'Heating Coil', loc: '445 150' },
      { key: 5, name: 'CC-SUP-01', type: 'Cooling Coil', loc: '565 150' },
      { key: 6, name: 'FAN-SUP-01', type: 'Supply Fan', loc: '685 150' },
      { key: 7, name: 'VAV-01', type: 'VAV Box', loc: '685 275' },
      { key: 8, name: 'ROOM-A', type: 'Protected Room', loc: '805 275' }
    ],
    links: [
      { from: 1, to: 2, fromPort: 'OUT', toPort: 'IN' },
      { from: 2, to: 3, fromPort: 'OUT', toPort: 'IN' },
      { from: 3, to: 4, fromPort: 'OUT', toPort: 'IN' },
      { from: 4, to: 5, fromPort: 'OUT', toPort: 'IN' },
      { from: 5, to: 6, fromPort: 'OUT', toPort: 'IN' },
      { from: 6, to: 7, fromPort: 'OUT', toPort: 'IN' },
      { from: 7, to: 8, fromPort: 'OUT', toPort: 'IN' }
    ]
  },
  'HVAC-EXTRACT': {
    accent: '#0891b2',
    nodes: [
      { key: 1, name: 'ROOM-B', type: 'Protected Room', loc: '100 160' },
      { key: 2, name: 'FD-EXT-01', type: 'Fire Damper', loc: '230 160' },
      { key: 3, name: 'HEPA-01', type: 'HEPA Filter', loc: '360 160' },
      { key: 4, name: 'CARB-01', type: 'Activated Carbon Filter', loc: '490 160' },
      { key: 5, name: 'FAN-EXT-01', type: 'Extract Fan', loc: '625 160' },
      { key: 6, name: 'DMP-EXT-01', type: 'Shutoff Damper', loc: '755 160' }
    ],
    links: [
      { from: 1, to: 2, fromPort: 'OUT', toPort: 'IN' },
      { from: 2, to: 3, fromPort: 'OUT', toPort: 'IN' },
      { from: 3, to: 4, fromPort: 'OUT', toPort: 'IN' },
      { from: 4, to: 5, fromPort: 'OUT', toPort: 'IN' },
      { from: 5, to: 6, fromPort: 'OUT', toPort: 'IN' }
    ]
  },
  'HVAC-SAFETY': {
    accent: '#0891b2',
    nodes: [
      { key: 1, name: 'OA-SAFETY', type: 'Air Intake', loc: '90 155' },
      { key: 2, name: 'FD-SAF-01', type: 'Fire Damper', loc: '210 155' },
      { key: 3, name: 'HEPA-SAF-01', type: 'HEPA Filter', loc: '330 155' },
      { key: 4, name: 'EH-SAF-01', type: 'Electric Heater', loc: '450 155' },
      { key: 5, name: 'AHU-SAF-01', type: 'Air Handling Unit', loc: '585 155' },
      { key: 6, name: 'HUM-SAF-01', type: 'Humidifier', loc: '720 155' },
      { key: 7, name: 'ROOM-SAF', type: 'Protected Room', loc: '835 155' },
      { key: 8, name: 'HR-01', type: 'Heat Recovery', loc: '585 300' }
    ],
    links: [
      { from: 1, to: 2, fromPort: 'OUT', toPort: 'IN' },
      { from: 2, to: 3, fromPort: 'OUT', toPort: 'IN' },
      { from: 3, to: 4, fromPort: 'OUT', toPort: 'IN' },
      { from: 4, to: 5, fromPort: 'OUT', toPort: 'IN' },
      { from: 5, to: 6, fromPort: 'OUT', toPort: 'IN' },
      { from: 6, to: 7, fromPort: 'OUT', toPort: 'IN' }
    ]
  }
};

const samples: Record<'ic', DomainSample> = {
  ic: {
    accent: '#7c3aed',
    nodes: [
      { key: 1, name: 'LS-001', type: 'Sensor', loc: '130 150' },
      { key: 2, name: 'LOGIC-A', type: '2oo3 Logic', loc: '350 150' },
      { key: 3, name: 'ACT-PTR', type: 'Actuation Signal', loc: '565 150' },
      { key: 4, name: 'PS-001', type: 'Power Supply', loc: '350 310' }
    ],
    links: [
      { from: 1, to: 2 },
      { from: 4, to: 2 },
      { from: 2, to: 3 }
    ]
  }
};

export function createModelBuilderDiagram(
  host: HTMLDivElement,
  domain: ModelDomain,
  systemId: HydraulicSystemId | ElectricalSystemId | HvacSystemId = 'PTR'
): go.Diagram {
  const $ = go.GraphObject.make;
  const sample = domain === 'hydraulic'
    ? hydraulicSamples[(systemId as HydraulicSystemId) in hydraulicSamples ? systemId as HydraulicSystemId : 'PTR']
    : domain === 'electrical'
      ? electricalSamples[(systemId as ElectricalSystemId) in electricalSamples ? systemId as ElectricalSystemId : 'ELEC-10KV']
      : domain === 'hvac'
        ? hvacSamples[(systemId as HvacSystemId) in hvacSamples ? systemId as HvacSystemId : 'HVAC-SUPPLY']
        : samples.ic;

  const diagram = $(go.Diagram, host, {
    'undoManager.isEnabled': true,
    layout: $(go.Layout, { isInitial: false, isOngoing: false }),
    allowDrop: true,
    allowSelect: true,
    allowZoom: true,
    maxSelectionCount: Infinity,
    minScale: 0.25,
    maxScale: 4,
    initialAutoScale: go.AutoScale.Uniform,
    initialContentAlignment: go.Spot.Center,
    padding: 34,
    grid: $(go.Panel, 'Grid',
      { gridCellSize: new go.Size(10, 10), visible: true },
      $(go.Shape, 'LineH', { stroke: '#edf2f7', strokeWidth: 0.8 }),
      $(go.Shape, 'LineV', { stroke: '#edf2f7', strokeWidth: 0.8 })
    ),
    'draggingTool.isGridSnapEnabled': true,
    'resizingTool.isGridSnapEnabled': true,
    'linkingTool.isUnconnectedLinkValid': false,
    'relinkingTool.isUnconnectedLinkValid': false
  });

  diagram.toolManager.mouseWheelBehavior = go.WheelMode.Zoom;
  diagram.toolManager.dragSelectingTool.isEnabled = true;
  diagram.toolManager.dragSelectingTool.isPartialInclusion = true;
  diagram.toolManager.dragSelectingTool.box = $(go.Part,
    { layerName: 'Tool' },
    $(go.Shape, {
      name: 'SHAPE',
      fill: 'rgba(37,99,235,0.08)',
      stroke: '#2563eb',
      strokeWidth: 1
    })
  );

  if (domain === 'hydraulic') {
    installHydraulicPidTemplates(diagram, { accent: sample.accent });
    installValidatedHydraulicTemplates(diagram, { accent: sample.accent });
    installApprovedPidSymbols(diagram);
    installPidTester(diagram);
  } else if (domain === 'electrical') {
    installElectricalSymbols(diagram);
  } else if (domain === 'hvac') {
    installHvacSymbols(diagram);
  }

  diagram.nodeTemplate = $(go.Node, 'Auto',
    {
      locationSpot: go.Spot.Center,
      resizable: true,
      selectionAdorned: true,
      fromLinkable: true,
      toLinkable: true,
      cursor: 'move'
    },
    new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
    $(go.Shape, 'RoundedRectangle', {
      fill: '#ffffff',
      stroke: sample.accent,
      strokeWidth: 1.5,
      minSize: new go.Size(122, 58),
      portId: '',
      fromSpot: go.Spot.AllSides,
      toSpot: go.Spot.AllSides
    }),
    $(go.Panel, 'Vertical', { margin: 8 },
      $(go.TextBlock, {
        font: '600 11px Inter, sans-serif',
        stroke: '#172033',
        editable: true,
        maxSize: new go.Size(150, NaN)
      }, new go.Binding('text', 'name').makeTwoWay()),
      $(go.TextBlock, {
        font: '9px Inter, sans-serif',
        stroke: '#64748b',
        margin: new go.Margin(3, 0, 0, 0)
      }, new go.Binding('text', 'type'))
    )
  );

  const engineeringLine = domain === 'hydraulic' || domain === 'electrical' || domain === 'hvac';
  const linkStroke = domain === 'hvac' ? '#0891b2' : '#1647ff';
  const baseLinkWidth = domain === 'hydraulic' ? 2.2 : engineeringLine ? 1.7 : 1.6;
  const isTest = (data: go.ObjectData) => data['pidClass'] === 'test' || data['relation'] === 'TEST';
  const isInstrument = (data: go.ObjectData) => data['pidClass'] === 'instrument' || data['relation'] === 'SUPPORT';
  const strokeFor = (data: go.ObjectData) => isTest(data) ? testColor
    : isInstrument(data) ? '#7c3aed' : engineeringLine ? linkStroke : '#64748b';
  const linkBaseWidth = (link: go.Link): number =>
    isTest(link.data) ? 2 : isInstrument(link.data) ? 1.6 : baseLinkWidth;
  const setLinkWidth = (link: go.Link, width: number): void => {
    const line = link.findObject('LINK_LINE') as go.Shape | null;
    if (line) line.strokeWidth = width;
  };

  diagram.linkTemplate = $(go.Link,
    {
      routing: go.Routing.AvoidsNodes,
      curve: go.Curve.JumpGap,
      corner: engineeringLine ? 2 : 4,
      relinkableFrom: true,
      relinkableTo: true,
      reshapable: true,
      selectionAdorned: true,
      adjusting: go.LinkAdjusting.End,
      cursor: 'pointer',
      mouseEnter: (_e: go.InputEvent, obj: go.GraphObject) => {
        const link = obj.part as go.Link;
        if (link && !link.isSelected) setLinkWidth(link, linkBaseWidth(link) + 0.7);
      },
      mouseLeave: (_e: go.InputEvent, obj: go.GraphObject) => {
        const link = obj.part as go.Link;
        if (link) setLinkWidth(link, linkBaseWidth(link) + (link.isSelected ? 1.2 : 0));
      },
      selectionChanged: (part: go.Part) => {
        const link = part as go.Link;
        setLinkWidth(link, linkBaseWidth(link) + (link.isSelected ? 1.2 : 0));
      }
    },
    // Test connections can only be moved through the attachment action.
    new go.Binding('adjusting', '', data => isTest(data) ? go.LinkAdjusting.None : go.LinkAdjusting.End),
    new go.Binding('relinkableFrom', '', data => !isTest(data)),
    new go.Binding('relinkableTo', '', data => !isTest(data)),
    new go.Binding('points', 'points').makeTwoWay(),
    $(go.Shape, {
      name: 'LINK_HIT',
      isPanelMain: true,
      stroke: 'rgba(15,23,42,0.001)',
      strokeWidth: 12
    }),
    $(go.Shape, {
        name: 'LINK_LINE',
        isPanelMain: true,
        stroke: engineeringLine ? linkStroke : '#64748b',
        strokeWidth: baseLinkWidth
      },
      new go.Binding('stroke', '', strokeFor),
      new go.Binding('strokeWidth', '', data => isTest(data) ? 2 : isInstrument(data) ? 1.6 : baseLinkWidth),
      new go.Binding('strokeDashArray', '', data =>
        isTest(data) ? [7, 4] : isInstrument(data) ? [4, 3] : null)
    ),
    $(go.Shape, {
      name: 'LINK_ARROW',
      toArrow: engineeringLine ? '' : 'Standard',
      stroke: engineeringLine ? linkStroke : '#64748b',
      fill: engineeringLine ? null : '#64748b',
      scale: 0.72
    })
  );

  const nodeData = sample.nodes.map(node => engineeringLine
    ? { ...node, category: node.type, angle: node.angle ?? 0 }
    : { ...node }
  );

  const model = new go.GraphLinksModel(nodeData, structuredClone(sample.links));
  if (domain === 'hydraulic') model.linkLabelKeysProperty = 'labelKeys';
  model.linkFromPortIdProperty = 'fromPort';
  model.linkToPortIdProperty = 'toPort';
  diagram.model = model;

  return diagram;
}
