import * as go from 'gojs';

interface PaletteNodeData {
  key: string;
  name: string;
  type: string;
  category: string;
  kbClass: string;
  groupLabel: string;
  description: string;
  source: string;
  reliabilityRole?: string;
  testCriterion?: string;
}

/**
 * Hydraulic P&ID palette presented as a compact engineering catalogue.
 * The visual metrics intentionally match Electrical / HVAC / I&C palettes:
 * fixed GoJS picture boxes, one stable column and no horizontal scrolling.
 */
export const ITEMS: PaletteNodeData[] = [
  { key: 'tpl-motor-pump', name: 'NEW-PO', type: 'Motor Pump', category: 'Motor Pump', kbClass: 'HYDRAULIC.MOTOR_PUMP', groupLabel: 'Equipment', description: 'Motor-driven hydraulic pump', source: './pid/motor-pump.svg' },
  { key: 'tpl-reheater', name: 'NEW-RH', type: 'Reheater', category: 'Reheater', kbClass: 'HYDRAULIC.REHEATER', groupLabel: 'Equipment', description: 'Process fluid heating / reheating equipment', source: './pid/reheater.svg' },
  { key: 'tpl-reservoir', name: 'NEW-RES', type: 'Reservoir', category: 'Reservoir', kbClass: 'HYDRAULIC.RESERVOIR', groupLabel: 'Equipment', description: 'Open reservoir or water storage basin', source: './pid/reservoir.svg' },
  { key: 'tpl-tank', name: 'NEW-TANK', type: 'Tank', category: 'Tank', kbClass: 'HYDRAULIC.TANK', groupLabel: 'Equipment', description: 'Closed process storage vessel', source: './pid/tank.svg' },
  { key: 'tpl-filter', name: 'NEW-FLT', type: 'Filter', category: 'Filter', kbClass: 'HYDRAULIC.FILTER', groupLabel: 'Equipment', description: 'Removes solids or debris from the fluid', source: './pid/filter.svg' },
  { key: 'tpl-diaphragm', name: 'NEW-DIA', type: 'Diaphragm', category: 'Diaphragm', kbClass: 'HYDRAULIC.DIAPHRAGM', groupLabel: 'Equipment', description: 'Restriction / diaphragm element in process line', source: './pid/diaphragm.svg' },

  { key: 'tpl-check-valve', name: 'NEW-CV', type: 'Check Valve', category: 'Check Valve', kbClass: 'HYDRAULIC.CHECK_VALVE', groupLabel: 'Valves', description: 'Prevents reverse flow in the hydraulic line', source: './pid/check-valve.svg' },
  { key: 'tpl-manual-valve', name: 'NEW-HV', type: 'Manual Valve', category: 'Manual Valve', kbClass: 'HYDRAULIC.MANUAL_VALVE', groupLabel: 'Valves', description: 'Manually operated isolation valve', source: './pid/manual-valve.svg' },
  { key: 'tpl-motorized-valve', name: 'NEW-MOV', type: 'Motorized Valve', category: 'Motorized Valve', kbClass: 'HYDRAULIC.MOTORIZED_VALVE', groupLabel: 'Valves', description: 'Electrically actuated isolation / control valve', source: './pid/motorized-valve.svg' },
  { key: 'tpl-relief-valve', name: 'NEW-RV', type: 'Relief Valve', category: 'Relief Valve', kbClass: 'HYDRAULIC.RELIEF_VALVE', groupLabel: 'Valves', description: 'Overpressure protection / relief device', source: './pid/relief-valve.svg' },
  { key: 'tpl-kd', name: 'NEW-KD', type: 'KD', category: 'KD', kbClass: 'HYDRAULIC.KD', groupLabel: 'Valves', description: 'Project-specific in-line hydraulic device', source: './pid/kd.svg' },
  { key: 'tpl-fip', name: 'NEW-FIP', type: 'FIP', category: 'FIP', kbClass: 'HYDRAULIC.FIP', groupLabel: 'Instrumentation', description: 'Process instrumentation / interface point', source: './pid/fip.svg' },

  { key: 'tpl-source', name: 'NEW-SOURCE', type: 'Source', category: 'Source', kbClass: 'HYDRAULIC.SOURCE', groupLabel: 'Reliability Structure', description: 'Functional hydraulic source for backward reliability tracing', source: './pid/source.svg', reliabilityRole: 'SOURCE' },
  { key: 'tpl-hyd-node', name: 'NEW-NODE', type: 'Hydraulic Node / Junction', category: 'Hydraulic Node / Junction', kbClass: 'HYDRAULIC.NODE', groupLabel: 'Reliability Structure', description: 'Topology node / tee used to split or merge hydraulic paths', source: './reliability/node.svg?v=1', reliabilityRole: 'NODE' },
  { key: 'tpl-hyd-target', name: 'NEW-TARGET', type: 'Hydraulic Target / Sink', category: 'Hydraulic Target / Sink', kbClass: 'HYDRAULIC.TARGET', groupLabel: 'Reliability Structure', description: 'Terminal consumer or required hydraulic function point', source: './reliability/target.svg?v=1', reliabilityRole: 'TARGET' },
  { key: 'tpl-tester', name: 'NEW-TEST', type: 'Tester', category: 'Tester', kbClass: 'HYDRAULIC.TESTER', groupLabel: 'Reliability Structure', description: 'Reliability test point: evaluates flow availability by tracing upstream paths', source: './pid/tester.svg', reliabilityRole: 'TESTER', testCriterion: 'FLOW_AVAILABLE' },
  { key: 'tpl-test-link', name: 'TEST-LINK', type: 'Test Link', category: 'Test Link', kbClass: 'HYDRAULIC.TEST_LINK', groupLabel: 'Reliability Structure', description: 'Logical link between a tested process point and its Tester', source: './pid/test-link.svg', reliabilityRole: 'TEST_LINK' },
  { key: 'tpl-hyd-flag', name: 'NEW-FLAG', type: 'Flag', category: 'Flag', kbClass: 'HYDRAULIC.FLAG', groupLabel: 'Reliability Structure', description: 'External PSA condition, plant state or mission flag', source: './reliability/flag.svg?v=1', reliabilityRole: 'FLAG' },
  { key: 'tpl-hyd-boundary', name: 'NEW-BND', type: 'Boundary', category: 'Boundary', kbClass: 'HYDRAULIC.BOUNDARY', groupLabel: 'Reliability Structure', description: 'Explicit model or system boundary', source: './reliability/boundary.svg?v=1', reliabilityRole: 'BOUNDARY' },
  { key: 'tpl-hyd-offpage', name: 'NEW-REF', type: 'Off-page Connector', category: 'Off-page Connector', kbClass: 'HYDRAULIC.OFF_PAGE', groupLabel: 'Reliability Structure', description: 'Continuation to another diagram or system view', source: './reliability/off-page.svg?v=1', reliabilityRole: 'OFF_PAGE' },
  { key: 'tpl-hyd-function', name: 'NEW-FUNC', type: 'Function Point', category: 'Function Point', kbClass: 'HYDRAULIC.FUNCTION_POINT', groupLabel: 'Reliability Structure', description: 'Named hydraulic function used as an AD / FT success criterion', source: './reliability/function-point.svg?v=1', reliabilityRole: 'FUNCTION_POINT', testCriterion: 'FLOW_AVAILABLE' },
  { key: 'tpl-transfer', name: 'NEW-TRANSFER', type: 'Transfer', category: 'Transfer', kbClass: 'HYDRAULIC.TRANSFER', groupLabel: 'Interfaces', description: 'Off-page or inter-system transfer connection', source: './pid/transfer.svg', reliabilityRole: 'BOUNDARY' },
  { key: 'tpl-hydraulic-link', name: 'HYD-LINK', type: 'Hydraulic Link', category: 'Hydraulic Link', kbClass: 'HYDRAULIC.LINK', groupLabel: 'Connections', description: 'Standard hydraulic process connection', source: './pid/hydraulic-link.svg' },

  { key: 'tpl-ic', name: 'I&C-SUPPORT', type: 'I&C', category: 'I&C', kbClass: 'SUPPORT.IC', groupLabel: 'Support', description: 'Instrumentation and control dependency', source: './pid/ic.svg' },
  { key: 'tpl-electrical-panel', name: 'ELEC-PANEL', type: 'Electrical Supply Panel', category: 'Electrical Supply Panel', kbClass: 'SUPPORT.ELECTRICAL_SUPPLY_PANEL', groupLabel: 'Support', description: 'Electrical power supply dependency', source: './pid/electrical-supply-panel.svg' },
  { key: 'tpl-maintenance', name: 'MAINT', type: 'Maintenance', category: 'Maintenance', kbClass: 'SUPPORT.MAINTENANCE', groupLabel: 'Support', description: 'Maintenance or out-of-service state', source: './pid/maintenance.svg?v=4' }
];

export function createHydraulicPalette(host: HTMLDivElement): go.Palette {
  const $ = go.GraphObject.make;

  const palette = $(go.Palette, host, {
    contentAlignment: go.Spot.TopLeft,
    padding: new go.Margin(4, 2, 6, 2),
    scrollMargin: new go.Margin(0),
    initialScale: 1,
    allowHorizontalScroll: false,
    hasHorizontalScrollbar: false,
    allowVerticalScroll: true,
    hasVerticalScrollbar: true,
    layout: $(go.GridLayout, {
      wrappingColumn: 1,
      wrappingWidth: 100000,
      spacing: new go.Size(0, 4),
      cellSize: new go.Size(1, 1),
      alignment: go.GridAlignment.Position,
      sorting: go.GridSorting.Ascending,
      comparer: (a: go.Part, b: go.Part) => {
        const order = ['Reliability Structure', 'Equipment', 'Valves', 'Instrumentation', 'Interfaces', 'Connections', 'Support'];
        const ga = order.indexOf(a.data?.groupLabel ?? '');
        const gb = order.indexOf(b.data?.groupLabel ?? '');
        if (ga !== gb) return ga - gb;
        return String(a.data?.type ?? '').localeCompare(String(b.data?.type ?? ''));
      }
    })
  });

  const makeRowTemplate = (): go.Node => $(go.Node, 'Auto', {
      cursor: 'grab',
      selectionAdorned: false,
      copyable: true,
      movable: true,
      minSize: new go.Size(196, 60)
    },
    $(go.Shape, 'RoundedRectangle', {
      name: 'ROW_BACKGROUND',
      fill: '#ffffff',
      stroke: '#d9e3ee',
      strokeWidth: 1,
      parameter1: 4,
      stretch: go.Stretch.Fill
    }),
    $(go.Panel, 'Table', {
        name: 'ROW_TABLE',
        width: 250,
        height: 60,
        padding: new go.Margin(4, 6, 4, 4),
        defaultAlignment: go.Spot.Left
      },
      $(go.RowColumnDefinition, { column: 0, width: 52 }),
      $(go.RowColumnDefinition, { column: 1 }),

      $(go.Panel, 'Spot', {
          name: 'SYMBOL_CELL',
          column: 0,
          width: 48,
          height: 44,
          alignment: go.Spot.Center
        },
        $(go.Picture, {
            name: 'SYMBOL_PICTURE',
            desiredSize: new go.Size(38, 30),
            maxSize: new go.Size(40, 32),
            imageStretch: go.ImageStretch.Uniform,
            imageAlignment: go.Spot.Center,
            alignment: go.Spot.Center
          },
          new go.Binding('source', 'source')
        )
      ),

      $(go.Panel, 'Vertical', {
          name: 'TEXT_PANEL',
          column: 1,
          alignment: go.Spot.Left,
          defaultAlignment: go.Spot.Left,
          stretch: go.Stretch.Horizontal
        },
        $(go.TextBlock, {
            name: 'TYPE_TEXT',
            width: 178,
            font: '700 8.6px Inter, sans-serif',
            stroke: '#172033',
            maxLines: 1,
            overflow: go.TextOverflow.Ellipsis
          },
          new go.Binding('text', 'type')
        ),
        $(go.TextBlock, {
            name: 'DESC_TEXT',
            margin: new go.Margin(2, 0, 0, 0),
            width: 178,
            font: '6.3px Inter, sans-serif',
            stroke: '#64748b',
            wrap: go.Wrap.Fit,
            maxLines: 2,
            overflow: go.TextOverflow.Ellipsis
          },
          new go.Binding('text', 'description')
        )
      )
    )
  );

  for (const category of new Set(ITEMS.map(item => item.category))) {
    palette.nodeTemplateMap.add(category, makeRowTemplate());
  }

  const model = new go.GraphLinksModel(ITEMS);
  model.copiesKey = false;
  palette.model = model;

  const syncRowWidths = (): void => {
    const rowWidth = Math.max(196, host.clientWidth - 10);
    const narrow = rowWidth < 250;
    const symbolColumn = narrow ? 48 : 52;
    const textWidth = Math.max(126, rowWidth - symbolColumn - 16);
    const pictureWidth = narrow ? 34 : 38;
    const pictureHeight = narrow ? 27 : 30;

    palette.nodes.each(node => {
      const row = node.findObject('ROW_TABLE');
      const symbolCell = node.findObject('SYMBOL_CELL');
      const picture = node.findObject('SYMBOL_PICTURE') as go.Picture | null;
      const typeText = node.findObject('TYPE_TEXT') as go.TextBlock | null;
      const descText = node.findObject('DESC_TEXT') as go.TextBlock | null;

      if (row) row.width = rowWidth;
      if (symbolCell) symbolCell.width = symbolColumn - 4;
      if (picture) {
        picture.desiredSize = new go.Size(pictureWidth, pictureHeight);
        picture.maxSize = new go.Size(pictureWidth + 2, pictureHeight + 2);
      }
      if (typeText) typeText.width = textWidth;
      if (descText) descText.width = textWidth;
    });

    palette.requestUpdate();
  };

  palette.addDiagramListener('InitialLayoutCompleted', syncRowWidths);
  const resizeObserver = new ResizeObserver(() => syncRowWidths());
  resizeObserver.observe(host);
  setTimeout(syncRowWidths);
  return palette;
}
