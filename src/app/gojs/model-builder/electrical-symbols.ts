import * as go from 'gojs';
import { ELECTRICAL_SYMBOLS, ElectricalSymbolDefinition } from './electrical-symbol-library';

import { equipmentTemplate, PortSpec } from './equipment-template';

export function electricalPortsFor(category: string): PortSpec[] {
  if (category === 'Electrical Source') return [{ id: 'OUT', spot: go.Spot.Right, from: true, to: false }];
  if (category === 'Electrical Node') {
    return [
      { id: 'LEFT', spot: go.Spot.Left, from: true, to: true },
      { id: 'RIGHT', spot: go.Spot.Right, from: true, to: true },
      { id: 'TOP', spot: go.Spot.Top, from: true, to: true },
      { id: 'BOTTOM', spot: go.Spot.Bottom, from: true, to: true }
    ];
  }
  if (category === 'Electrical Load') return [{ id: 'IN', spot: go.Spot.Left, from: false, to: true }];
  if (category === 'Voltage Tester') return [{ id: 'TEST', spot: go.Spot.Left, from: true, to: true }];
  if (category === 'Electrical Tester Link') {
    return [
      { id: 'A', spot: go.Spot.Left, from: true, to: true },
      { id: 'B', spot: go.Spot.Right, from: true, to: true }
    ];
  }
  if (category === 'Electrical Flag') return [{ id: 'COND', spot: go.Spot.Right, from: true, to: false }];
  if (category === 'Electrical Boundary' || category === 'Electrical Off-page' || category === 'Point of Interest') {
    return [
      { id: 'IN', spot: go.Spot.Left, from: true, to: true },
      { id: 'OUT', spot: go.Spot.Right, from: true, to: true }
    ];
  }
  if (/Generator|GES/.test(category)) {
    return [{ id: 'OUT', spot: go.Spot.Right, from: true, to: false }];
  }
  if (/Battery/.test(category)) {
    return [
      { id: 'DC_IN', spot: go.Spot.Left, from: false, to: true },
      { id: 'DC_OUT', spot: go.Spot.Right, from: true, to: false }
    ];
  }
  if (/Switchboard/.test(category)) {
    return [
      { id: 'IN', spot: new go.Spot(0, 0.3), from: false, to: true },
      { id: 'IN_2', spot: new go.Spot(0, 0.7), from: false, to: true },
      { id: 'OUT', spot: go.Spot.Right, from: true, to: false },
      { id: 'FEEDER_A', spot: new go.Spot(1, 0.16), from: true, to: false },
      { id: 'FEEDER_B', spot: new go.Spot(1, 0.84), from: true, to: false }
    ];
  }
  return [
    { id: 'IN', spot: go.Spot.Left, from: false, to: true },
    { id: 'OUT', spot: go.Spot.Right, from: true, to: false }
  ];
}

/**
 * GoJS rendering uses fixed display boxes rather than multiplying the source
 * SVG dimensions. This keeps every equipment family readable and prevents a
 * large intrinsic SVG/viewBox from producing oversized or clipped nodes.
 */
function displaySizeFor(symbol: ElectricalSymbolDefinition, palette: boolean): go.Size {
  if (palette) {
    if (/TA Transformer/.test(symbol.category)) return new go.Size(38, 31);
    if (/Transformer/.test(symbol.category)) return new go.Size(36, 30);
    if (/GES/.test(symbol.category)) return new go.Size(40, 28);
    if (/Switchboard/.test(symbol.category)) return new go.Size(38, 27);
    return new go.Size(36, 26);
  }

  if (/Electrical Source|Electrical Load|Voltage Tester|Electrical Node|Electrical Tester Link|Electrical Flag|Electrical Boundary|Electrical Off-page|Point of Interest/.test(symbol.category)) return new go.Size(48, 36);
  if (/TA Transformer/.test(symbol.category)) return new go.Size(58, 46);
  if (/Transformer/.test(symbol.category)) return new go.Size(54, 44);
  if (/GES/.test(symbol.category)) return new go.Size(64, 42);
  if (/Unit Generator/.test(symbol.category)) return new go.Size(56, 40);
  if (/Switchboard/.test(symbol.category)) return new go.Size(67, 46);
  if (/Battery/.test(symbol.category)) return new go.Size(52, 32);
  if (/Breaker|Contactor/.test(symbol.category)) return new go.Size(48, 34);
  return new go.Size(48, 36);
}

export function installElectricalSymbols(target: go.Diagram | go.Palette, palette = false): void {
  for (const symbol of ELECTRICAL_SYMBOLS) {
    const size = displaySizeFor(symbol, palette);
    target.nodeTemplateMap.add(symbol.category,
      equipmentTemplate(symbol, size, '#1647ff', electricalPortsFor(symbol.category), palette)
    );
  }
}
