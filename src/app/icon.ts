import { Component, Input } from '@angular/core';

// The enclosing button or link supplies the accessible name.
const paths: Record<string, string> = {
  search: 'M17.5 10.25a7.25 7.25 0 1 1-14.5 0 7.25 7.25 0 1 1 14.5 0ZM15.5 15.5 21 21',
  close: 'M6 6 18 18M6 18 18 6',
  plus: 'M5 12H19M12 5V19',
  minus: 'M5 12H19',
  'chevron-down': 'm6 9 6 6 6-6',
  'chevron-up': 'm6 15 6-6 6 6',
  'chevron-left': 'm15 6-6 6 6 6',
  'chevron-right': 'm9 6 6 6-6 6',
  menu: 'M3 5H21M3 12H21M3 19H21',
  'panel-left': 'M5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 4 5 4ZM9 4V20',
  'panel-right': 'M5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 4 5 4ZM15 4V20',
  hydraulic: 'M3 9c3-4 6 4 9 0s6 4 9 0M3 14c3-4 6 4 9 0s6 4 9 0M3 19c3-4 6 4 9 0s6 4 9 0',
  electrical: 'M14 2 4 14H11L10 22 20 10H13Z',
  ic: 'M2 12H6L10 3L14 21L18 12H22',
  hvac: 'M3 8H15a3 3 0 1 0-3-3M2 12H20a2 2 0 1 0-2-2M5 16H13a3 3 0 1 1-3 3',
  ft: 'M4 3 20 12 4 21Z',
  tree: 'M8 3H16V9H8ZM12 9V12M6 15V12H18V15M3 15H9V21H3ZM15 15H21V21H15Z',
  classes: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  rules: 'M3 6l2 2 4-5M12 6H21M3 15l2 2 4-5M12 15H21M12 19H18M12 10H18',
  import: 'M12 3V15L7 10M12 15L17 10M3 15V20H21V15',
  export: 'M12 15V3L7 8M12 3L17 8M3 15V20H21V15',
  save: 'M4 3H16L21 8V21H3V3ZM8 3V9H15V3M7 21V14H17V21',
  undo: 'M4 4V11H11M4 11Q8 6 13 6a8 8 0 0 1 7 11',
  redo: 'M20 4V11H13M20 11Q16 6 11 6a8 8 0 0 0-7 11',
  'select-all': 'M3 7V3H7M17 3H21V7M3 17V21H7M17 21H21V17M3 12H3.01M21 12H21.01M12 21H12.01M12 3H12.01M8 8H16V16H8Z',
  clear: 'M8 5H21V19H8L2 12ZM11 9L17 15M11 15L17 9',
  connect: 'M3 3H9V9H3ZM15 15H21V21H15ZM9 6H14Q18 6 18 10V15',
  trash: 'M3 6H21M5 6L6 21H18L19 6M9 6V3H15V6M10 10V17M14 10V17',
  fit: 'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15M8 8H16V16H8Z',
  properties: 'M3 5H7M11 5H21M3 12H13M17 12H21M3 19H8M12 19H21M7 3H11V7H7ZM13 10H17V14H13ZM8 17H12V21H8Z',
  warning: 'M12 3L22 20H2ZM12 9V13M12 16V16.2',
  failures: 'M12 3L22 20H2ZM12 9V13M12 16V16.2',
  check: 'M4 12 9 17 20 6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11V16M12 7.5V8',
  filter: 'M3 4H21L14 12V19L10 21V12Z',
  star: 'M12 2L15 9L22 9.5L16.75 14.5L18 21L12 18L6 21L7.25 14.5L2 9.5L9 9Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6V12L16 14',
  pin: 'M8 3H16L15 10L19 14V15H5V14L9 10ZM12 15V22',
  more: 'M5 12H5.5M12 12H12.5M19 12H19.5',
  settings: 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM10 2H14L15 5L18 6L20 6L22 10L20 12L22 14L20 18L18 18L15 19L14 22H10L9 19L6 18H4L2 14L4 12L2 10L4 6H6L9 5Z',
  copy: 'M9 9H21V21H9ZM15 5V3H3V15H5',
  locate: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM12 2V7M12 17V22M2 12H7M17 12H22',
  edit: 'M4 15L16 3L21 8L9 20L3 21ZM13 6L18 11',
  ports: 'M8 3H16V14H8ZM8 6H3M8 11H3M16 6H21M16 11H21M12 14V21',
  'arrow-right': 'M3 12H21M14 5L21 12L14 19',
  external: 'M10 5H4V20H19V14M13 3H21V11M21 3L10 14',
  test: 'M8 3H16M10 3V10L4 20H20L14 10V3M8 14H16',
  grid: 'M3 3H21V21H3ZM3 9H21M3 15H21M9 3V21M15 3V21',
  layers: 'M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16',
  folder: 'M3 5H10L12 7H21V20H3ZM3 10H21',
  play: 'M5 4L20 12L5 20Z',
  link: 'M10 7L13 4a5 5 0 0 1 7 7L17 14M7 10L4 13a5 5 0 0 0 7 7L14 17M8 16L16 8'
};

@Component({
  selector: 'nps-icon',
  standalone: true,
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    [attr.stroke-width]="name === 'more' ? 3 : 1.8" stroke-linecap="round" stroke-linejoin="round"
    [attr.width]="size" [attr.height]="size" aria-hidden="true">
    <path [attr.d]="icons[name]"></path>
  </svg>`,
  styles: [':host { display:inline-flex; vertical-align:middle; flex:none; color:inherit; }']
})
export class IconComponent {
  @Input({ required: true }) name!: string;
  @Input() size = 16;
  protected readonly icons = paths;
}
