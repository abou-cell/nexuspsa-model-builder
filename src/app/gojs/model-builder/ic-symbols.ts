import * as go from 'gojs';
import { IC_SYMBOLS } from './ic-symbol-library';
import { equipmentTemplate, input, junction, output, PortSpec } from './equipment-template';

const logic = new Set(['AND Logic', 'OR Logic', 'Voting k/N']);
const groups = new Map(IC_SYMBOLS.map(symbol => [symbol.category, symbol.groupLabel]));

/** Stable IDs survive changes in input count, e.g. CH1 remains CH1 on a 2→3 edit.
 * Invalid data produces no channels rather than allocating unbounded arrays. */
export function logicPorts(n: number): { id: string }[] {
  if (!Number.isInteger(n) || n < 1 || n > 32) return [];
  return Array.from({ length: n }, (_, index) => ({ id: 'CH' + (index + 1) }));
}

export function icPortsFor(category: string, n = category === 'Voting k/N' ? 3 : 2): PortSpec[] {
  const power = input('PWR', go.Spot.Top);
  if (logic.has(category)) {
    const channels = logicPorts(n).map(({ id }, index) => input(id, new go.Spot(0, (index + 0.5) / n)));
    return category === 'Voting k/N' ? [...channels, power, output('OUT')] : [...channels, output('OUT')];
  }

  switch (category) {
    case 'Signal Source':
      return [output('OUT')];
    case 'Signal Node':
      return [
        junction('LEFT', go.Spot.Left), junction('RIGHT', go.Spot.Right),
        junction('TOP', go.Spot.Top), junction('BOTTOM', go.Spot.Bottom)
      ];
    case 'Command Target':
      return [input('IN')];
    case 'Signal Tester':
      return [junction('TEST', go.Spot.Left)];
    case 'IC Tester Link':
      return [junction('A', go.Spot.Left), junction('B', go.Spot.Right)];
    case 'IC Flag':
    case 'Detected Failure Flag':
    case 'Permissive / Interlock':
      return [output('COND')];
    case 'IC Boundary':
      return [junction('IN', go.Spot.Left), junction('OUT', go.Spot.Right)];
    case 'Remote I/O Panel':
      return [
        ...[1, 2, 3, 4].map(i => input('AI' + i, new go.Spot(0, (i - 0.5) / 4))),
        power, output('BUS')
      ];
    case 'I/O Module':
      return [input('AI1', new go.Spot(0, 0.27)), input('DI1', new go.Spot(0, 0.73)), power, output('BUS')];
    case 'PLC / Control Cabinet':
    case 'Safety PLC / Protection Cabinet':
      return [
        input('BUS'), power,
        output('NET', new go.Spot(1, 0.25)), output('OUT', new go.Spot(1, 0.75))
      ];
    case 'Network Switch':
      return [input('NET1', new go.Spot(0, 0.25)), input('NET2', new go.Spot(0, 0.75)), power, output('OUT')];
    case 'Interposing Relay':
      return [input('IN'), power, output('OUT')];
    case 'Positioner':
      return [input('IN'), output('OUT')];
  }

  const group = groups.get(category);
  if (group === 'Field Sensors & Instruments') return [output('OUT')];
  if (group === 'Final Elements & Actuators') return [input('IN')];
  if (group === 'Power & Support' && category !== 'Maintenance / Test Terminal') return [output('OUT')];
  return [input('IN'), output('OUT')];
}

export function installIcSymbols(target: go.Diagram | go.Palette, palette = false): void {
  for (const symbol of IC_SYMBOLS) {
    const category = symbol.category;
    const voter = category === 'Voting k/N';
    const isLogic = logic.has(category);
    const scale = palette ? 0.46 : 0.75;
    const size = new go.Size(symbol.width * scale, symbol.height * scale);
    // The channel itemArray supplies the pin objects. Fixed pins stay attached
    // directly to the image and are not recreated by vote edits.
    const fixed = icPortsFor(category).filter(port => !port.id.startsWith('CH'));
    const channels = isLogic ? new go.Binding('itemArray', '', data =>
      data.channels ?? logicPorts(data.n ?? (voter ? 3 : 2))
    ) : undefined;
    const code = voter ? new go.Binding('text', '', data =>
      String(data.k ?? 2) + 'oo' + String(data.n ?? 3)
    ) : undefined;
    target.nodeTemplateMap.add(category, equipmentTemplate(symbol, size, '#2563eb', fixed, palette, { channels, code }));
  }
}
