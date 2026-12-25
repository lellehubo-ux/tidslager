import { t } from '../i18n/t';
import { paragraphs } from '../texter/textStore';
import type { ItemText } from '../types';

// The post's own description and places, shown unchanged (hard rule 1). Nothing while loading or when the post has
// no text, so the view reads the same offline as without a description.
export function SourceText({ text }: { text: ItemText | null | undefined }) {
  if (!text) return null;
  const parts = text.d ? paragraphs(text.d) : [];
  return (
    <>
      {parts.length > 0 && (
        <div className="source-text">
          <p className="meta source-text-label">{t('item.fromSource')}</p>
          {parts.map((part, at) => (
            <p key={at} className="description">{part}</p>
          ))}
        </div>
      )}
      {text.p && text.p.length > 0 && <p className="meta source-places">{t('item.places', { places: text.p.join(', ') })}</p>}
    </>
  );
}
