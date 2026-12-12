import * as go from 'gojs';
import { detailFont, sharedSymbolSize, tagFont, tagWidth } from './diagram-style';

export interface PortSpec {
  id: string;
  spot: go.Spot;
  from: boolean;
  to: boolean;
}

export const input = (id: string, spot = go.Spot.Left): PortSpec => ({ id, spot, from: false, to: true });
export const output = (id: string, spot = go.Spot.Right): PortSpec => ({ id, spot, from: true, to: false });
export const junction = (id: string, spot: go.Spot): PortSpec => ({ id, spot, from: true, to: true });

interface EquipmentSymbol {
  name: string;
  source: string;
  rating: string;
  kbClass: string;
  symbolCode?: string;
}

const $ = go.GraphObject.make;
const idleOpacity = 0.6;

// Break long ratings between complete measurements. Keeping the longer
// outer group on its own line leaves room for adjacent orthogonal links.
function ratingLabel(value: string): string {
  if (!value || value.length <= 18 || !/^\d/.test(value)) return value;
  const parts = value.split(' · ');
  if (parts.length === 2) return parts.join('\n');
  if (parts.length === 3) {
    const [a, b, c] = parts;
    return a.length > c.length ? a + '\n' + b + ' · ' + c : a + ' · ' + b + '\n' + c;
  }
  return value;
}

function portShape(spec: PortSpec, accent: string): go.Shape {
  // A fractional spot locates the terminal on the SVG, while the link exits
  // the *centre of that edge* of the circular handle, including after rotation.
  const side = spec.spot.x === 0 ? go.Spot.Left : spec.spot.x === 1 ? go.Spot.Right
    : spec.spot.y === 0 ? go.Spot.Top : go.Spot.Bottom;
  const direction = spec.from && spec.to ? 'In / out' : spec.from ? 'Output' : 'Input';
  return $(go.Shape, 'Circle', {
    alignment: spec.spot,
    desiredSize: new go.Size(7, 7),
    stroke: spec.id === 'PWR' ? '#475569' : accent,
    fill: '#fff',
    strokeWidth: 1.5,
    opacity: idleOpacity,
    portId: spec.id,
    fromLinkable: spec.from,
    toLinkable: spec.to,
    toMaxLinks: spec.to && !spec.from ? 1 : Infinity,
    fromSpot: side, toSpot: side,
    cursor: 'crosshair',
    toolTip: $('ToolTip', $(go.TextBlock, { font: '600 12px Inter, sans-serif', margin: 5 },
      new go.Binding('text', '', (_data, obj) => {
        const handle = (obj.part as go.Adornment)?.adornedObject;
        return (handle?.portId || spec.id) + ' · ' + direction;
      })
    ))
  }, new go.Binding('opacity', '', (_, obj) => obj.part?.isSelected ? 1 : idleOpacity));
}

/** Use the image as the fixed location anchor. Labels stay upright and
 * editing a tag never moves a terminal or its connected links. */
export function equipmentTemplate(
  symbol: EquipmentSymbol, size: go.Size, accent: string, ports: PortSpec[], palette: boolean,
  options: { code?: go.Binding; channels?: go.Binding } = {}
): go.Node {
  const panel = $(go.Panel, 'Spot', { name: 'SYMBOL' },
    new go.Binding('angle', 'angle').makeTwoWay(),
    $(go.Picture, symbol.source, {
      name: 'PICTURE', desiredSize: palette ? size : sharedSymbolSize(symbol.source) ?? size,
      imageStretch: go.ImageStretch.Uniform,
      imageAlignment: go.Spot.Center
    })
  );
  if (symbol.symbolCode) {
    const code = $(go.TextBlock, symbol.symbolCode, {
      alignment: symbol.source.includes('instrument-bubble') ? new go.Spot(0.5, 0.43) : go.Spot.Center,
      background: '#ffffff', stroke: '#0b223d',
      font: palette ? '700 10px Inter, sans-serif' : '700 12px Inter, sans-serif'
    });
    if (options.code) code.bind(options.code);
    panel.add(code);
  }

  if (!palette) {
    ports.forEach(port => panel.add(portShape(port, accent)));
    if (options.channels) {
      const pin = portShape(input('CH'), accent);
      pin.bind(new go.Binding('portId', 'id'));
      const stack = $(go.Panel, 'Vertical', {
        isPanelMain: true,
        itemTemplate: $(go.Panel, 'Horizontal', { margin: new go.Margin(2, 0) }, pin)
      }, options.channels);
      panel.add($(go.Panel, 'Spot', { alignment: go.Spot.Left },
        $(go.Shape, 'LineV', { stroke: '#cbd5e1', width: 1, stretch: go.Stretch.Vertical }), stack
      ));
    }
  }

  const showPorts = (node: go.Node, show: boolean) => {
    node.ports.each(port => { if (port.portId) port.opacity = show ? 1 : idleOpacity; });
  };

  return $(go.Node, 'Vertical', {
      locationSpot: go.Spot.Center, locationObjectName: 'PICTURE',
      rotateObjectName: 'SYMBOL', rotatable: !palette, resizable: false,
      cursor: palette ? 'grab' : 'move',
      selectionChanged: part => showPorts(part as go.Node, part.isSelected),
      mouseEnter: (_event, obj) => showPorts(obj.part as go.Node, true),
      mouseLeave: (_event, obj) => showPorts(obj.part as go.Node, !!obj.part?.isSelected),
      toolTip: $('ToolTip',
        $(go.TextBlock, [symbol.name, symbol.rating, symbol.kbClass].join('\n'), {
          font: '12px Inter, sans-serif', margin: 6, stroke: '#172033'
        })
      )
    },
    new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
    panel,
    $(go.TextBlock, {
        name: 'TAG', margin: new go.Margin(3, 0, 0, 0), font: tagFont,
        background: '#ffffff', stroke: '#172033', textAlign: 'center',
        editable: !palette, maxSize: new go.Size(tagWidth, NaN), wrap: go.Wrap.Fit
      }, palette ? new go.Binding('text', 'type') : new go.Binding('text', 'name').makeTwoWay()
    ),
    $(go.TextBlock, ratingLabel(symbol.rating), {
      margin: new go.Margin(1, 0, 0, 0), font: detailFont,
      stroke: '#475569', background: '#ffffff', textAlign: 'center',
      maxSize: new go.Size(112, NaN), wrap: go.Wrap.Fit
    }, new go.Binding('text', 'rating', ratingLabel))
  );
}
