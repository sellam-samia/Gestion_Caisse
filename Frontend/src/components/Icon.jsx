const PATHS = {
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  swap: 'M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4',
  safe: 'M4 5h16v14H4zM12 9a3 3 0 100 6 3 3 0 000-6z',
  file: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  dl: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  sl: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 114 2c-.8.6-1.5 1-1.5 2M12 17h.01',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  pbox: 'M5 4h14v16H5zM12 9v6M9 12h6',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  hammer: 'M13 3l5 5-2 2-5-5zM11 5L3 13l4 4 8-8M7 21h10',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  cl: 'M15 5l-7 7 7 7',
  cr: 'M9 5l7 7-7 7',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  mosque: 'M3 21h18M5 21v-6a7 7 0 0114 0v6M12 8V4M12 4l1.6-1.4M9.5 21v-4a2.5 2.5 0 015 0v4',
  search: 'M11 19a8 8 0 110-16 8 8 0 010 16zM21 21l-4.35-4.35',
  edit: 'M12 20h9M16.5 3.5a2.12 2.12 0 013 3L8 18l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5',
};

export default function Icon({ name, size = 20, stroke = 1.9, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={PATHS[name]} />
    </svg>
  );
}
