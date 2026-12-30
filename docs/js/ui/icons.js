/** One stroke-icon set, drawn on a 24px grid. */
const PATHS = {
  home: '<path d="M3.5 11.2 12 4l8.5 7.2M6 9.6V20h12V9.6M10 20v-5.5h4V20"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M4 7.4l2.2 1.3M17.8 15.3l2.2 1.3M4 16.6l2.2-1.3M17.8 8.7 20 7.4"/><circle cx="12" cy="12" r="6.8"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  trophy: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4.2c0 3.2 1.2 5 3.7 5.3M16.5 5.5h3.3c0 3.2-1.2 5-3.7 5.3M12 14v3.5M8.5 20.5h7M10 17.5h4v3h-4z"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M10.6 18.2h2.8"/>',
  chip: '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="4.6"/><path d="M12 3.2v4.2M12 16.6v4.2M3.2 12h4.2M16.6 12h4.2"/>',
  bank: '<path d="M3.5 9.5 12 4l8.5 5.5zM5.5 10v7.5M10 10v7.5M14 10v7.5M18.5 10v7.5M3.5 20.2h17"/>',
  star: '<path d="m12 3.4 2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.7l6-.8z"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7v5.4l3.4 2"/>',
  help: '<circle cx="12" cy="12" r="8.8"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.5c-.9.4-1.3 1-1.3 1.9M12 16.9v.1"/>',
  chart: '<path d="M4 4v16h16M7.5 15.5l3.6-4.4 3 2.6 4.6-6.4"/>',
  door: '<path d="M6 20.5V4.2L15 3v18l-9-.5zM15 5h3.5v15H15M12 12v.1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  save: '<path d="M5 4h11l3.5 3.5V20H5zM8.5 4v5h6V4M8 20v-6h8.5v6"/>',
  map: '<path d="m3.5 6 5.7-2.2 5.6 2.4L20.5 4v14l-5.7 2.2-5.6-2.4L3.5 20zM9.2 3.8v14M14.8 6.2v14"/>',
  lock: '<rect x="5.2" y="10.6" width="13.6" height="9.6" rx="2"/><path d="M8.2 10.6V8a3.8 3.8 0 0 1 7.6 0v2.6"/>',
  undo: '<path d="M8 5 4 9l4 4M4 9h9.5a5.5 5.5 0 0 1 0 11H9"/>',
  repeat: '<path d="M17 3.5 20.5 7 17 10.5M20.5 7H8a4.5 4.5 0 0 0-4.5 4.5M7 20.5 3.5 17 7 13.5M3.5 17H16a4.5 4.5 0 0 0 4.5-4.5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.4"/><path d="M8.5 8.5v.1M15.5 15.5v.1M12 12v.1M15.5 8.5v.1M8.5 15.5v.1"/>',
  cards: '<rect x="4" y="6" width="10" height="14.5" rx="2" transform="rotate(-8 9 13)"/><path d="m13 4.3 5.4 1a2 2 0 0 1 1.6 2.3l-1.7 9.6a2 2 0 0 1-2 1.7"/>',
  camera: '<path d="M3.5 8.5h4L9.2 5.6h5.6l1.7 2.9h4v11h-17z"/><circle cx="12" cy="13.6" r="3.5"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
};

export function iconSvg(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] ?? PATHS.star}</svg>`;
}
