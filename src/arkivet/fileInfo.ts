import { t } from '../i18n/t';
import type { Item } from '../types';

// "2,3 MB" with a Swedish decimal comma. Unit names live in sv.json (hard rule 6).
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} ${t('file.unit.byte')}`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} ${t('file.unit.kb')}`;
  return `${(kb / 1024).toFixed(1).replace('.', ',')} ${t('file.unit.mb')}`;
}

const KIND_KEYS = {
  image: 'file.kind.image',
  pdf: 'file.kind.pdf',
  unknown: 'file.kind.unknown',
} as const;

// "PDF, 2,3 MB" for the "Öppna originalet" button.
export function fileInfo(item: Pick<Item, 'fullKind' | 'fullBytes'>): string {
  const kind = t(KIND_KEYS[item.fullKind]);
  return item.fullBytes ? `${kind}, ${formatBytes(item.fullBytes)}` : kind;
}

// True when the profile sets a size limit and the original is over it (unknown sizes are not blocked).
export function isTooLarge(item: Pick<Item, 'fullBytes'>, maxBytes: number | undefined): boolean {
  return maxBytes !== undefined && item.fullBytes !== undefined && item.fullBytes > maxBytes;
}
