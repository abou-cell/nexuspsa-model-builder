import { Component, Input } from '@angular/core';
import type { Entry } from './catalog';

/** Keep the same symbol, aspect ratio and markings in every component list. */
@Component({
  selector: 'nps-symbol-thumbnail',
  standalone: true,
  host: { class: 'thumb', 'aria-hidden': 'true' },
  template: `
    <img [src]="entry.source" alt="" draggable="false" width="44" height="36" />
    @if (entry.symbolCode) {
      <b [class.bubble]="entry.source.includes('instrument-bubble')">{{ entry.symbolCode }}</b>
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      position: relative;
      flex: none;
      width: 52px;
      height: 42px;
      border-radius: 6px;
      background: white;
      box-shadow: inset 0 0 0 1px var(--nps-border);
      pointer-events: none;
    }
    img { object-fit: contain; max-width: 100% }
    b { position: absolute; background: white; color: #113155; font: 700 9px/1.1 Arial, sans-serif }
    b.bubble { transform: translateY(-23%); background: transparent }
  `
})
export class SymbolThumbnailComponent {
  @Input({ required: true }) entry!: Entry;
}
