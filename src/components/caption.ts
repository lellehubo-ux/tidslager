import { yearText } from '../arkivet/maps';
import type { ListItem } from '../types';

// Title and year joined with one comma. Punctuation at the end of the source title is dropped only in this join,
// so "…kyrkans tak." never reads "tak., 1916"; the source text itself is shown unchanged everywhere else.
export function captionOf(item: Pick<ListItem, 'title' | 'year'>): string {
  const title = item.title.trim().replace(/[\s.,;:]+$/u, '');
  const year = yearText(item);
  return year && !title.endsWith(year) ? `${title}, ${year}` : title;
}
