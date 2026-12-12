import * as go from 'gojs';
import { HVAC_SYMBOLS } from './hvac-symbol-library';

import { equipmentTemplate, PortSpec } from './equipment-template';

export function hvacPortsFor(category: string): PortSpec[] {
  if (category === 'Air Source') return [{ id: 'OUT', spot: go.Spot.Right, from: true, to: false }];
  if (category === 'Air Node') {
    return [
      { id: 'LEFT', spot: go.Spot.Left, from: true, to: true },
      { id: 'RIGHT', spot: go.Spot.Right, from: true, to: true },
      { id: 'TOP', spot: go.Spot.Top, from: true, to: true },
      { id: 'BOTTOM', spot: go.Spot.Bottom, from: true, to: true }
    ];
  }
  if (category === 'Zone Consumer') return [{ id: 'IN', spot: go.Spot.Left, from: false, to: true }];
  if (category === 'Airflow Tester' || category === 'Delta-P Tester') return [{ id: 'TEST', spot: go.Spot.Left, from: true, to: true }];
  if (category === 'HVAC Tester Link') {
    return [
      { id: 'A', spot: go.Spot.Left, from: true, to: true },
      { id: 'B', spot: go.Spot.Right, from: true, to: true }
    ];
  }
  if (category === 'HVAC Flag') return [{ id: 'COND', spot: go.Spot.Right, from: true, to: false }];
  if (category === 'HVAC Boundary' || category === 'HVAC Off-page') {
    return [
      { id: 'IN', spot: go.Spot.Left, from: true, to: true },
      { id: 'OUT', spot: go.Spot.Right, from: true, to: true }
    ];
  }
  if (/Air Intake/.test(category)) {
    return [{ id: 'OUT', spot: go.Spot.Right, from: true, to: false }];
  }
  if (/Protected Room/.test(category)) {
    return [
      { id: 'IN', spot: go.Spot.Left, from: false, to: true },
      { id: 'OUT', spot: go.Spot.Right, from: true, to: false }
    ];
  }
  if (/Heat Recovery/.test(category)) {
    return [
      { id: 'SUP_IN', spot: new go.Spot(0, 0.32), from: false, to: true },
      { id: 'SUP_OUT', spot: new go.Spot(1, 0.32), from: true, to: false },
      { id: 'EXT_IN', spot: new go.Spot(1, 0.68), from: false, to: true },
      { id: 'EXT_OUT', spot: new go.Spot(0, 0.68), from: true, to: false }
    ];
  }
  return [
    { id: 'IN', spot: go.Spot.Left, from: false, to: true },
    { id: 'OUT', spot: go.Spot.Right, from: true, to: false }
  ];
}

export function installHvacSymbols(target: go.Diagram | go.Palette, palette = false): void {
  for (const symbol of HVAC_SYMBOLS) {
    const scale = palette ? 0.46 : 0.78;
    const size = new go.Size(symbol.width * scale, symbol.height * scale);
    target.nodeTemplateMap.add(symbol.category,
      equipmentTemplate(symbol, size, '#087f96', hvacPortsFor(symbol.category), palette)
    );
  }
}
