import { forwardRef } from 'react';
import { IconStrata, ModeIcon } from '../../components/icons';
import { useCatalogMap } from '../../content/useCatalogMap';
import { t, tOr, type StringKey } from '../../i18n/t';
import { modeLabel } from '../../nav/labels';
import { profile } from '../../profile';

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;

// A slide with a public catalogue map on top, its credit line on the picture, and the text on paper below.
export const PictureSlide = forwardRef<HTMLHeadingElement, { imageId: number; title: string; text: string; index: number }>(
  function PictureSlide({ imageId, title, text, index }, heading) {
    const map = useCatalogMap(imageId);
    return (
      <section className="intro-slide" aria-labelledby={`intro-title-${index}`}>
        <div className="intro-image">
          {map && <img src={map.thumb} alt="" />}
          {map && (
            <p className="intro-credit">
              {map.creator} · {map.institution} · {map.licence} ·{' '}
              <a href={map.sourceUrl} target={newTab} rel="noreferrer">{t('source.link')}&nbsp;↗</a>
            </p>
          )}
        </div>
        <div className="intro-body">
          <h2 id={`intro-title-${index}`} ref={heading} tabIndex={-1} className="intro-title">{title}</h2>
          <p className="intro-text">{text}</p>
        </div>
      </section>
    );
  },
);

// The last slide: the five ways in, one per tab, each with the icon the user will see in the tab bar.
export const WaysSlide = forwardRef<HTMLHeadingElement, { index: number }>(function WaysSlide({ index }, heading) {
  const modes = Object.keys(profile.modes);
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches;
  return (
    <section className="intro-slide is-ways" aria-labelledby={`intro-title-${index}`}>
      <div className="intro-body">
        <h2 id={`intro-title-${index}`} ref={heading} tabIndex={-1} className="intro-title">{t('intro.3.title')}</h2>
        <ul className="intro-ways">
          <li>
            <span className="intro-way-icon"><IconStrata /></span>
            <span><strong>{t('tab.start')}</strong><span className="meta">{t('intro.startLead')}</span></span>
          </li>
          {modes.map((mode) => (
            <li key={mode}>
              <span className="intro-way-icon"><ModeIcon mode={mode} /></span>
              <span><strong>{modeLabel(mode)}</strong><span className="meta">{tOr(`modeLead.${mode}`, '')}</span></span>
            </li>
          ))}
        </ul>
        <p className="intro-text">{t((wide ? 'intro.3.textWide' : 'intro.3.text') as StringKey)}</p>
      </div>
    </section>
  );
});
