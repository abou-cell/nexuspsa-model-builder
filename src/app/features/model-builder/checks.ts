import * as go from 'gojs';
import { CATALOG } from '../knowledge/catalog';

export interface Finding {
  severity: 'error' | 'warning';
  message: string;
  part: go.Part;
  code: string;
}

type Issue = Pick<Finding, 'code' | 'message'>;
const classes = new Map(CATALOG.map(entry => [entry.kbClass, entry]));
const logicClasses = new Set(['IC.AND_LOGIC', 'IC.OR_LOGIC', 'IC.VOTING_LOGIC']);

// Nominal contracts for fixed-voltage symbols. Do not parse labels or apply a
// single voltage to both sides of a transformer, rectifier or inverter.
type Contract = { input?: string; output?: string };
const passThrough = (voltage: string): Contract => ({ input: voltage, output: voltage });
const electrical = new Map<string, Contract>([
  ['ELECTRICAL.SWITCHBOARD_10KV', passThrough('10000 Vac')],
  ['ELECTRICAL.SWITCHBOARD_690V', passThrough('690 Vac')],
  ['ELECTRICAL.SWITCHBOARD_400V', passThrough('400 Vac')],
  ['ELECTRICAL.SWITCHBOARD_220VDC', passThrough('220 Vdc')],
  ['ELECTRICAL.SWITCHBOARD_125VDC', passThrough('125 Vdc')],
  ['ELECTRICAL.TRANSFORMER_TS', { input: '24000 Vac', output: '10000 Vac' }],
  ['ELECTRICAL.TRANSFORMER_TA', { input: '10000 Vac', output: '690 Vac' }],
  ['ELECTRICAL.CHARGER_RECTIFIER', { input: '400 Vac', output: '220 Vdc' }],
  ['ELECTRICAL.CONVERTER', { input: '220 Vdc', output: '125 Vdc' }],
  ['ELECTRICAL.INVERTER', { input: '220 Vdc', output: '230 Vac' }]
]);

const icOutputs = new Map<string, string>([
  ...['TEMPERATURE_SENSOR', 'PRESSURE_SENSOR', 'FLOW_SENSOR', 'LEVEL_SENSOR', 'SMART_TRANSMITTER']
    .map(name => ['IC.' + name, 'analog'] as const),
  ...['LIMIT_SWITCH', 'PROXIMITY_SENSOR', 'AND_LOGIC', 'OR_LOGIC', 'VOTING_LOGIC', 'INTERPOSING_RELAY']
    .map(name => ['IC.' + name, 'boolean'] as const),
  ...['POWER_SUPPLY_24VDC', 'UPS_SUPPLY', 'POWER_DISTRIBUTION_PANEL']
    .map(name => ['IC.' + name, 'power'] as const),
  ['IC.NETWORK_SWITCH', 'network']
]);

function medium(domain: string, node: go.Node, port: string, output: boolean): string | undefined {
  if (port === 'PWR') return 'power';
  if (port === 'COND') return 'boolean';
  switch (domain) {
    case 'hydraulic':
      if (['CTRL', 'SIG_OUT', 'SIG_IN', 'SIG', 'SENSOR_A', 'SENSOR_B'].includes(port)) return 'signal';
      if (port === 'REF') return undefined;
      return 'fluid';
    case 'electrical':
      return electrical.get(node.data.kbClass)?.[output ? 'output' : 'input'];
    case 'ic':
      if (/^(CH|DI)\d+$/.test(port)) return 'boolean';
      if (/^AI\d+$/.test(port)) return 'analog';
      if (/^NET\d*$/.test(port)) return 'network';
      if (port === 'BUS') return 'I/O bus';
      return output ? icOutputs.get(node.data.kbClass) : undefined;
    case 'hvac':
      if (port.startsWith('SUP_') || node.category === 'Supply Fan') return 'supply air';
      if (port.startsWith('EXT_') || node.category === 'Extract Fan') return 'exhaust air';
      return undefined;
    default:
      return undefined;
  }
}

// Reuse the same checks for a new wire, a reconnection and an existing link.
// During reconnection the previous link still occupies its original port.
function problem(domain: string, from: go.Node, fp: string, to: go.Node, tp: string, current: go.Link | null): Issue | undefined {
  const mismatch = (message: string) => ({ code: 'TYPE_MISMATCH', message });
  if (from === to) return mismatch('Choose a different destination component.');
  const out = from.findPort(fp);
  const input = to.findPort(tp);
  // findPort falls back to the default port when the requested ID is missing.
  if (!fp || !tp || out.portId !== fp || input.portId !== tp) {
    return { code: 'PORT_UNKNOWN', message: 'Select two existing, named ports.' };
  }
  if (current?.data.labelKeys?.length &&
      (!['IN','BND','LEFT','RIGHT','TOP','BOTTOM','A','B'].includes(tp)||
       !['OUT','BND','LEFT','RIGHT','TOP','BOTTOM','A','B'].includes(fp))) {
    return mismatch('Move the test point before changing a pipe into a different connection.');
  }
  const tap = from.category === 'Test Tap';
  const tester = classes.get(to.data.kbClass)?.reliabilityRole === 'TESTER';
  if (tap && (!tester || tp !== 'TEST' || fp !== 'TAP')) return mismatch('A pipe tap must end at a tester.');
  if (tester && domain === 'hydraulic' && !tap && !(from.category === 'Function Point' && fp === 'TEST')) {
    return mismatch('Use Test link to attach the tester to a pipe or select a function point.');
  }
  if (classes.get(from.data.kbClass)?.reliabilityRole === 'TESTER') {
    return mismatch('Connect an observation point to the tester input.');
  }
  if ((!tap && !out.fromLinkable) || !input.toLinkable) return mismatch('Connect an output to an input.');
  const other = (link: go.Link) => link !== current;
  if (from.findLinksTo(to, fp, tp).any(other)) {
    return { code: 'DUPLICATE_LINK', message: 'These ports are already connected.' };
  }
  const maxInputs = to.data.kbClass === 'HVAC.DELTA_P_TESTER' ? 2 : 1;
  if (Array.from(to.findLinksInto(tp)).filter(other).length >= maxInputs) {
    return { code: 'PORT_OCCUPIED', message: 'This input is occupied. Choose another port or reconnect its existing link.' };
  }
  if (tester) return;
  if (fp === 'TEST' || current?.data?.relation === 'TEST') return mismatch('A test link must end at a tester.');
  const source = medium(domain, from, fp, true);
  const target = medium(domain, to, tp, false);
  if (source && target && source !== target) return mismatch('Cannot connect ' + source + ' to ' + target + '.');
  if (source !== target && (source === 'power' || target === 'power')) {
    return mismatch('Connect a supply output to a power input.');
  }
  return;
}

export function connectionError(domain: string, from: go.Node, fromPort: string, to: go.Node, toPort: string, current: go.Link | null): string {
  return problem(domain, from, fromPort, to, toPort, current)?.message ?? '';
}

function checkLogic(node: go.Node, report: (code: string, message: string, severity?: Finding['severity']) => void): void {
  const { kbClass, n, k } = node.data;
  const voter = kbClass === 'IC.VOTING_LOGIC';
  if (!Number.isInteger(n) || n < 1 || n > 32 || (voter && (!Number.isInteger(k) || k < 1 || k > n))) {
    report('VOTE_INVALID', voter ? 'Use integers with 1 ≤ k ≤ n ≤ 32.' : 'Use 1 to 32 channels.');
    return;
  }
  const seen = new Set<go.Node>();
  const missing: string[] = [];
  for (let i = 1; i <= n; i++) {
    const id = 'CH' + i;
    const source = node.findLinksInto(id).first()?.fromNode;
    if (!source) missing.push(id);
    else if (seen.has(source)) report('SHARED_SOURCE', id + ' shares an upstream source. Review dependencies.', 'warning');
    else seen.add(source);
  }
  if (missing.length) report('PORT_REQUIRED', 'Connect ' + missing.join(', ') + '.');
}

/** Diagram integrity only. Does not infer functional availability or FT readiness. */
export function checkDiagram(diagram: go.Diagram, domain: string): Finding[] {
  const issues: Finding[] = [];
  const tags = new Set<string>();
  diagram.nodes.each(node => {
    const { name, kbClass } = node.data;
    const tag = String(name ?? '').trim();
    const report = (code: string, message: string, severity: Finding['severity'] = 'error') =>
      issues.push({ code, message: (tag || node.category) + ' · ' + message, severity, part: node });
    if (node.category === 'Test Tap') {
      if (!node.labeledLink || node.labeledLink.data.pidClass !== 'pipe' || node.linksConnected.count !== 1) {
        report('TAP_INVALID', 'Attach this observation to one pipe and one tester.');
      }
      return;
    }
    const entry = classes.get(kbClass);
    if (!entry || entry.domain !== domain || entry.category !== node.category) {
      report('KB_UNRESOLVED', 'Resolve the class and symbol in the component library.');
    }
    if (!tag) report('TAG_MISSING', 'Enter a component tag.');
    else if (tags.has(tag.toUpperCase())) report('DUPLICATE_TAG', 'Choose a unique tag.');
    tags.add(tag.toUpperCase());
    if (logicClasses.has(kbClass)) checkLogic(node, report);
    else if (entry?.reliabilityRole === 'TESTER') {
      if (!node.linksConnected.count) report('PORT_REQUIRED', 'Attach the tester to the circuit.');
      else if (kbClass === 'HVAC.DELTA_P_TESTER' && node.linksConnected.count < 2) {
        report('PORT_REQUIRED', 'Select a second pressure reference.');
      }
    } else if (!node.linksConnected.count && entry?.reliabilityRole !== 'FLAG') {
      report('ORPHAN', 'No connections. Review this component.', 'warning');
    }
  });
  diagram.links.each(link => {
    const from = link.fromNode;
    const to = link.toNode;
    const fp = link.fromPortId;
    const tp = link.toPortId;
    const issue = from && to ? problem(domain, from, fp, to, tp, link)
      : { code: 'DANGLING_LINK', message: 'Reconnect the missing endpoint.' };
    if (!issue) return;
    const endpoints = (from?.data?.name ?? from?.category ?? '?') + '.' + fp + ' → ' + (to?.data?.name ?? '?') + '.' + tp;
    issues.push({ code: issue.code, message: endpoints + ' · ' + issue.message, severity: 'error', part: link });
  });
  return issues;
}
