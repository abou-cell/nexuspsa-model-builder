import { ITEMS } from '../../gojs/model-builder/hydraulic-palette';
import { ELECTRICAL_SYMBOLS } from '../../gojs/model-builder/electrical-symbol-library';
import { IC_SYMBOLS } from '../../gojs/model-builder/ic-symbol-library';
import { HVAC_SYMBOLS } from '../../gojs/model-builder/hvac-symbol-library';
import { hydraulicPortsFor } from '../../gojs/model-builder/approved-pid-symbols';
import { electricalPortsFor } from '../../gojs/model-builder/electrical-symbols';
import { icPortsFor } from '../../gojs/model-builder/ic-symbols';
import { hvacPortsFor } from '../../gojs/model-builder/hvac-symbols';
import { HYDRAULIC_COMPONENT_CLASSES } from '../../core/knowledge-base/hydraulic-knowledge-base';
import { HYDRAULIC_V1_KB } from '../../core/ft-generation/knowledge-base.contract';

export interface Entry {
  domain: string;
  name: string;
  category: string;
  kbClass: string;
  groupLabel: string;
  source: string;
  description: string;
  rating?: string;
  reliabilityRole?: string;
  testCriterion?: string;
  symbolCode?: string;
}

export const CATALOG: Entry[] = [
  ...ITEMS.map(item => ({ ...item, domain: 'hydraulic', name: item.type })),
  ...ELECTRICAL_SYMBOLS.map(item => ({ ...item, domain: 'electrical' })),
  ...IC_SYMBOLS.map(item => ({ ...item, domain: 'ic' })),
  ...HVAC_SYMBOLS.map(item => ({ ...item, domain: 'hvac' }))
];

export interface Port {
  id: string;
  direction: string;
  service: string;
  x: number;
  y: number;
}
export interface Mode {
  code: string;
  name: string;
  category: string;
  suffix?: string;
  source?: string;
}
export interface Rule {
  id: string;
  name: string;
  condition: string;
  result: string;
}
export interface Parameter {id: string; unit: string; value: string}
export interface Profile {
  ports: Port[];
  modes: Mode[];
  rules: Rule[];
  parameters: Parameter[];
}

export const DOMAIN_NAMES: Record<string, string> = {
  hydraulic: 'Hydraulic', electrical: 'Electrical', ic: 'I&C', hvac: 'HVAC'
};

const serviceNames: Record<string, string> = {
  TEST: 'Observation', PWR: 'Power', CTRL: 'Command', PROC: 'Process', SIG: 'Signal',
  BUS: 'Network', COND: 'Condition', NET: 'Network', REF: 'Reference'
};

export function portsForClass(entry: Entry, n?: number): Port[] {
  const cat = entry.category;
  const geometry = entry.domain === 'hydraulic' ? hydraulicPortsFor(cat)
    : entry.domain === 'electrical' ? electricalPortsFor(cat)
    : entry.domain === 'ic' ? icPortsFor(cat, n ?? (entry.kbClass === 'IC.VOTING_LOGIC' ? 3 : 2))
    : hvacPortsFor(cat);
  return geometry.map(({id, from, to, spot}) => ({
    id, direction: from && to ? 'BOTH' : from ? 'OUT' : 'IN',
    service: serviceNames[id] ?? (/^CH\d+$/.test(id) ? 'Boolean' : DOMAIN_NAMES[entry.domain]),
    x: spot.x, y: spot.y
  }));
}

// Only direct ID matches are safe. Similar names in older libraries need a reviewed migration.
export function getProfile(classId: string): Profile {
  const entry = CATALOG.find(c => c.kbClass === classId);
  if (!entry) return {ports: [], modes: [], rules: [], parameters: []};
  const kb = HYDRAULIC_COMPONENT_CLASSES.find(row => row.id === classId);
  const modes: Mode[] = kb?.failureModes.map(m => ({...m, source: 'Hydraulic library'}))
    ?? HYDRAULIC_V1_KB.getClass(classId)?.failureModes.map(m => ({
      code: m.code, name: m.description, category: 'Unspecified', suffix: m.basicEventSuffix, source: 'Hydraulic v1'
    })) ?? [];
  const rules: Rule[] = kb?.rules.map(r => ({...r})) ?? [];
  const parameters: Parameter[] = [];
  if (['IC.AND_LOGIC', 'IC.OR_LOGIC', 'IC.VOTING_LOGIC'].includes(classId)) {
    const vote = classId === 'IC.VOTING_LOGIC';
    parameters.push({id:'n', unit:'channels', value:vote ? '3' : '2'});
    if (vote) parameters.push({id:'k', unit:'required', value:'2'});
    rules.push({
      id: classId + '.OUT', name:'Boolean combination',
      condition: vote ? 'AT_LEAST(k, CH1…CHn)' : classId === 'IC.AND_LOGIC' ? 'AND(CH1…CHn)' : 'OR(CH1…CHn)',
      result: 'OUT is true • ideal logic only'
    });
  }
  return {ports: portsForClass(entry), modes, rules, parameters};
}
