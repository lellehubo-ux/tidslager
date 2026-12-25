// Line icons for the premium look: 24 px grid, 1.5 px stroke, currentColor. Always decorative (aria-hidden);
// the button or link around an icon carries the text or aria-label.
import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export const IconPlus = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>;
export const IconMinus = () => <Icon><path d="M5 12h14" /></Icon>;
export const IconReset = () => <Icon><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></Icon>;
export const IconExpand = () => <Icon><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Icon>;
export const IconClose = () => <Icon><path d="M6 6l12 12M18 6 6 18" /></Icon>;
export const IconBack = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>;
export const IconArrow = () => <Icon><path d="M5 12h14M13 6l6 6-6 6" /></Icon>;
export const IconExternal = () => <Icon><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></Icon>;
export const IconLocate = () => <Icon><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="7.5" /></Icon>;
// Start tab: three offset stacked arcs, the motif of the app icon (layers of time).
export const IconStrata = () => <Icon><path d="M4 9.5c2.5-3 13.5-3 16 0" /><path d="M5.5 14c2.5-3 12.5-3 15 0" /><path d="M3.5 18.5c2.5-3 13.5-3 16 0" /></Icon>;
export const IconChevron = () => <Icon><path d="M9 5l7 7-7 7" /></Icon>;
export const IconChevronLeft = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>;
export const IconCloudOff = () => <Icon><path d="M3 3l18 18" /><path d="M8.5 6.6A6 6 0 0 1 17.6 10 4 4 0 0 1 20 17M16 19H7a4.5 4.5 0 0 1-1.4-8.8" /></Icon>;
export const IconShare = () => <Icon><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></Icon>;
export const IconDevice = () => <Icon><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></Icon>;

// Bottom tabs, one per mode.
const MODE_ICONS: Record<string, ReactNode> = {
  // Här: a compass needle
  har: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5 13.4 13.4 8.5 15.5l2.1-4.9z" /></>,
  // Då och nu: two overlapping sheets
  'da-och-nu': <><rect x="3.5" y="6.5" width="12" height="13" rx="1.5" /><path d="M8.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 20.5 5v11a1.5 1.5 0 0 1-1.5 1.5h-3.5" /></>,
  // Arkivet: an open book
  arkivet: <><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" /><path d="M12 6.5v13" /></>,
  // Mitt Stockholm: a house
  'mitt-stockholm': <><path d="M4 11 12 4l8 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5h4v5" /></>,
};

export function ModeIcon({ mode }: { mode: string }) {
  return <Icon>{MODE_ICONS[mode] ?? <circle cx="12" cy="12" r="8" />}</Icon>;
}
