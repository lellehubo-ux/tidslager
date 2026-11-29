// The source's alt text is sometimes empty or a generic link text ("Öppna kartan i jpg-format.").
// Fall back to the item title in those cases.
export function altText(item: { alt: string; title: string }): string {
  const alt = item.alt.trim();
  return !alt || /^öppna/i.test(alt) ? item.title : alt;
}
