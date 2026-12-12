import * as go from 'gojs';

export const testColor = '#b45309';
const tapCategory = 'Test Tap';

/** A label node is owned by a pipe. GoJS positions it along the complete
 * route, including after a vertex move, a reshape or an undo. No absolute
 * coordinates, split pipe, or extra process edge are required. */
export function installPidTester(diagram: go.Diagram): void {
  const $ = go.GraphObject.make;
  diagram.nodeTemplateMap.add(tapCategory,
    $(go.Node, 'Spot', {
        layerName: 'Foreground',
        selectable: false, movable: false, copyable: false, pickable: false,
        avoidable: false, segmentIndex: NaN, segmentFraction: 0.5,
        locationSpot: go.Spot.Center
      },
      new go.Binding('segmentFraction', 'fraction'),
      $(go.Shape, 'Circle', {
        desiredSize: new go.Size(8, 8), stroke: '#ffffff', strokeWidth: 1.5,
        fill: testColor, portId: 'TAP', fromSpot: go.Spot.AllSides
      })
    )
  );

  // Removing the pipe removes its labels and outgoing tests automatically.
  // Removing the tester or a test wire must also remove the now-unused tap.
  // SelectionDeleted runs inside deleteSelection's own undo transaction.
  diagram.addDiagramListener('SelectionDeleted', () => removeUnusedTaps(diagram));
}

function removeUnusedTaps(diagram: go.Diagram): void {
  const model = diagram.model as go.GraphLinksModel;
  const empty: go.Node[] = [];
  diagram.nodes.each(node => {
    if (node.category === tapCategory && !node.linksConnected.count) empty.push(node);
  });
  for (const tap of empty) {
    const pipe = tap.labeledLink;
    if (pipe) model.removeLabelKeyForLinkData(pipe.data, tap.key);
    model.removeNodeData(tap.data);
  }
}

function tapFraction(diagram: go.Diagram, pipe: go.Link): number {
  const shape = pipe.path;
  const geometry = shape?.geometry;
  if (!shape || !geometry) return 0.5;
  const local = shape.getLocalPoint(diagram.lastInput.documentPoint);
  const fraction = geometry.getFractionForPoint(local);
  if (!Number.isFinite(fraction)) return 0.5;
  // A toolbar action may have no pointer over this pipe. Use its midpoint.
  const projected = geometry.getPointAlongPath(fraction);
  if (Math.hypot(projected.x - local.x, projected.y - local.y) > 12) return 0.5;
  return Math.min(0.9, Math.max(0.1, fraction));
}

/** Move an existing measurement, or create one. One tester observes one
 * point. A second tester on the same pipe can have a different position. */
export function attachTester(diagram: go.Diagram, tester: go.Node, pipe: go.Link): boolean {
  const model = diagram.model;
  if (!(model instanceof go.GraphLinksModel) || model.linkLabelKeysProperty !== 'labelKeys'
      || diagram.isReadOnly || model.isReadOnly || tester.diagram !== diagram || pipe.diagram !== diagram
      || tester.category !== 'Tester' || tester.findPort('TEST')?.portId !== 'TEST'
      || !pipe.fromNode || !pipe.toNode || pipe.fromNode === tester || pipe.toNode === tester
      || (pipe.data.pidClass && pipe.data.pidClass !== 'pipe')
      || (pipe.data.relation && pipe.data.relation !== 'PROCESS')
      || !['OUT', 'LEFT', 'RIGHT', 'TOP', 'BOTTOM', 'BND', 'A', 'B'].includes(pipe.fromPortId)
      || !['IN', 'LEFT', 'RIGHT', 'TOP', 'BOTTOM', 'BND', 'A', 'B'].includes(pipe.toPortId)) return false;

  const incoming: go.Link[] = [];
  tester.findLinksInto('TEST').each(link => incoming.push(link));
  const fraction = tapFraction(diagram, pipe);
  diagram.commit(() => {
    const currentTap = incoming[0]?.fromNode;
    if (incoming.length === 1 && currentTap?.category === tapCategory && currentTap.labeledLink === pipe) {
      model.set(currentTap.data, 'fraction', fraction);
      return;
    }
    for (const link of incoming) diagram.remove(link);
    removeUnusedTaps(diagram);
    const tap = { name: 'Test tap', category: tapCategory, type: tapCategory, fraction };
    model.addNodeData(tap);
    const key = model.getKeyForNodeData(tap);
    model.addLabelKeyForLinkData(pipe.data, key);
    model.addLinkData({
      from: key, fromPort: 'TAP', to: tester.key, toPort: 'TEST',
      pidClass: 'test', relation: 'TEST'
    });
  }, 'Attach flow tester');
  return true;
}
