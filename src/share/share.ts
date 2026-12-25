// "Dela" (UX review 24): title, year and the link to the Stockholmskällan post. Only fields from the post itself
// (hard rule 1); the app's own address is not shared, so nothing about the route (e.g. Släkten) leaves the device.
import { t } from '../i18n/t';
import type { ListItem } from '../types';

export interface ShareData {
  title: string;
  text: string;
  url: string;
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** The parts of `navigator` sharing uses, so tests can pass a stand-in. */
export interface ShareNavigator {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  clipboard?: { writeText: (text: string) => Promise<void> };
}

/** Title, year as written in `tid` (left out when the source has none) and the post's link. */
export function shareDataFor(item: Pick<ListItem, 'title' | 'year' | 'sourceUrl'>): ShareData {
  const year = item.year.label.trim();
  const text = year && year !== '-' ? t('share.text', { title: item.title, year }) : item.title;
  return { title: item.title, text, url: item.sourceUrl };
}

/**
 * The system share sheet when the browser has one, otherwise the link copied to the clipboard.
 * A user who closes the share sheet gets 'cancelled', which shows no message.
 */
export async function shareItem(data: ShareData, nav: ShareNavigator): Promise<ShareResult> {
  if (nav.share && (!nav.canShare || nav.canShare(data))) {
    try {
      await nav.share(data);
      return 'shared';
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
      // NotAllowedError and similar: fall through to copying.
    }
  }
  if (nav.clipboard) {
    try {
      await nav.clipboard.writeText(`${data.text}\n${data.url}`);
      return 'copied';
    } catch {
      // Clipboard blocked (no permission, not a secure context): the caller shows the link as text.
    }
  }
  return 'failed';
}
