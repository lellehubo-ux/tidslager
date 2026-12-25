import { premium } from '../profile/look';

// A short vibration for answers and saves (premium look, DESIGN-V2 §6.2). Only in the installed app and never
// under reduced motion; never on ordinary taps.
const PATTERNS = { light: 8, success: [10, 40, 10], error: 30 } as const;

export function haptic(kind: keyof typeof PATTERNS): void {
  if (!premium) return; // the plain look (enkel) behaves exactly as before
  try {
    if (!window.matchMedia('(display-mode: standalone)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate?.(PATTERNS[kind] as number | number[]);
  } catch {
    // No vibration support: nothing to do.
  }
}
