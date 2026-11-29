import type { Item } from '../types';

// "2,3 MB" with a Swedish decimal comma.
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} byte`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} kB`;
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`;
}

const KIND_NAMES: Record<Item['fullKind'], string> = { image: 'Bild', pdf: 'PDF', unknown: 'Fil' };

// "PDF, 2,3 MB" for the "Öppna originalet" button.
export function fileInfo(item: Pick<Item, 'fullKind' | 'fullBytes'>): string {
  const kind = KIND_NAMES[item.fullKind];
  return item.fullBytes ? `${kind}, ${formatBytes(item.fullBytes)}` : kind;
}
