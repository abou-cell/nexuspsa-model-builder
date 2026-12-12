import * as go from 'gojs';

export const diagramPadding = 34;
export const tagFont = '600 12px Inter, sans-serif';
export const detailFont = '11px Inter, sans-serif';
export const tagWidth = 134;

export const isTest = (data: go.ObjectData) => data['pidClass'] === 'test' || data['relation'] === 'TEST';

// These shared SVGs have the same 100 × 70 viewBox in every domain.
// Keep each symbol's terminals on its edges even when changing workspace.
const sharedWidths = new Map([
  ['node', 44], ['flag', 48], ['detected-flag', 48], ['boundary', 48],
  ['off-page', 52], ['tester', 60], ['dp-tester', 60]
]);

export function sharedSymbolSize(source: string): go.Size | undefined {
  const name = /^\.\/reliability\/([^/]+)\.svg(?:\?|$)/.exec(source)?.[1];
  const width = name && sharedWidths.get(name);
  return width ? new go.Size(width, width * 0.7) : undefined;
}
