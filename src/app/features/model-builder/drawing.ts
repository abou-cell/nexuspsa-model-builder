import * as go from 'gojs';
import { ModelDomain } from '../../gojs/model-builder/model-builder-diagram';
import { logicPorts } from '../../gojs/model-builder/ic-symbols';
import { CATALOG, Entry } from '../knowledge/catalog';
import { EngineeringSystem } from './systems';

export interface Drawing {
  version: 1;
  domain: ModelDomain;
  systemId: string;
  description: string;
  nodes: Record<string, any>[];
  links: Record<string, any>[];
  scale?: number;
  position?: string;
  fitted?: boolean;
}
export function identify(data: any, entry: Entry) {
  Object.assign(data, {
    category: entry.category,
    type: entry.category,
    kbClass: entry.kbClass,
    reliabilityRole: entry.reliabilityRole,
    testCriterion: entry.testCriterion
  });
  if (['IC.AND_LOGIC', 'IC.OR_LOGIC', 'IC.VOTING_LOGIC'].includes(entry.kbClass)) {
    const voting = entry.kbClass === 'IC.VOTING_LOGIC';
    data.n ??= voting ? 3 : 2;
    if (voting) data.k ??= 2;
    data.channels = logicPorts(data.n);
  }
}

export function snapshot(diagram: go.Diagram, system: EngineeringSystem): Drawing {
  const raw = JSON.parse(diagram.model.toJson());
  return {
    version: 1,
    domain: system.domain,
    systemId: system.id,
    description: system.description,
    nodes: raw.nodeDataArray,
    links: raw.linkDataArray ?? [],
    scale: diagram.scale,
    position: go.Point.stringify(diagram.position)
  };
}

const validKey = (key: unknown) =>
  typeof key === 'number'
    ? Number.isSafeInteger(key)
    : typeof key === 'string' && key.length > 0 && key.length < 160;
const validPoint = (value: unknown) => typeof value === 'string' && go.Point.parse(value).isReal();
export function parseDrawing(text: string, domain: ModelDomain): Drawing {
  // Read only data, never instantiate classes or evaluate bindings from an imported file.
  const raw = JSON.parse(text, (key, value) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error('Invalid key');
    return value;
  });
  const bad = () => {
    throw Error('Invalid drawing. Import a NexusPSA export from this workspace.');
  };
  if (
    raw?.version !== 1 ||
    raw.domain !== domain ||
    !Array.isArray(raw.nodes) ||
    !Array.isArray(raw.links) ||
    raw.nodes.length > 5000 ||
    raw.links.length > 15000 ||
    typeof raw.systemId !== 'string' ||
    typeof raw.description !== 'string'
  )
    bad();
  const keys = new Set<go.Key>();
  for (const n of raw.nodes) {
    if (!validKey(n.key) || keys.has(n.key)) bad();
    keys.add(n.key);
    if (domain === 'hydraulic' && n.category === 'Test Tap') continue;
    const entry = CATALOG.find((e) => e.domain === domain && e.kbClass === n.kbClass);
    if (
      !entry ||
      n.category !== entry.category ||
      typeof n.name !== 'string' ||
      !validPoint(n.loc) ||
      (n.angle != null && !Number.isFinite(n.angle)) ||
      (n.n != null && !logicPorts(n.n).length) ||
      (n.k != null && (!Number.isInteger(n.k) || n.k < 1 || n.k > n.n))
    )
      return bad();
    identify(n, entry);
  }
  for (const l of raw.links) {
    if (!keys.has(l.from) || !keys.has(l.to) || typeof l.fromPort !== 'string' || typeof l.toPort !== 'string')
      bad();
    if (l.labelKeys != null && (!Array.isArray(l.labelKeys) || l.labelKeys.some((k: go.Key) => !keys.has(k))))
      bad();
    if (l.points != null && (!Array.isArray(l.points) || l.points.length % 2 || !l.points.every(Number.isFinite)))
      bad();
  }
  const taps = raw.nodes.filter((n: any) => n.category === 'Test Tap');
  for (const tap of taps) {
    const owners = raw.links.filter((l: any) => l.labelKeys?.includes(tap.key));
    const ends = raw.links.filter((l: any) => l.from === tap.key && l.pidClass === 'test');
    if (owners.length !== 1 || ends.length !== 1 || owners[0].pidClass !== 'pipe') bad();
  }
  if (raw.position && !validPoint(raw.position)) bad();
  if (raw.scale != null && (!Number.isFinite(raw.scale) || raw.scale < 0.24 || raw.scale > 4.01)) bad();
  return raw;
}

export function storageKey(domain: string, systemId: string) {
  return 'nexus.v1.' + domain + '.' + systemId;
}
export function allDrawings(): Drawing[] {
  const rows: Drawing[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith('nexus.v1.')) continue;
    try {
      const row = JSON.parse(localStorage.getItem(key)!);
      if (
        row?.version === 1 &&
        Array.isArray(row.nodes) &&
        row.domain &&
        row.systemId &&
        storageKey(row.domain, row.systemId) === key
      )
        rows.push(row);
    } catch {
      /* Leave unreadable drafts untouched. */
    }
  }
  return rows;
}
