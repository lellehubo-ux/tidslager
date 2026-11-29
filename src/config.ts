// Hosting addresses live here and nowhere else (GRIND 2). The catalogue stores only file names.
export const ZOOM_BASE_URL = 'https://lellehubo-ux.github.io/tidslager-zoom/';

export function zoomUrl(fileName: string): string {
  return `${ZOOM_BASE_URL}${fileName}`;
}
