import type { CatalogueSource, WebSource } from '../../chat/answer';
import { IconExternal } from '../../components/icons';
import { t } from '../../i18n/t';
import { profile } from '../../profile';

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;

// The sources under an answer (hard rule 1): catalogue posts with creator, institution, licence and the link to
// Stockholmskällan, opening in the app where it has a page; web pages apart, under "Från webben".
export function SourceCards({ cited, web, anchor }: { cited: CatalogueSource[]; web: WebSource[]; anchor: string }) {
  if (cited.length === 0 && web.length === 0) return <p className="meta chat-no-sources">{t('chat.noSources')}</p>;
  return (
    <div className="chat-sources">
      {cited.length > 0 && (
        <section aria-label={t('chat.sources')}>
          <h3 className="chat-sources-heading">{t('chat.sources')}</h3>
          <ol className="chat-source-list">
            {cited.map((s, i) => (
              <li key={s.id} id={`${anchor}-${s.id}`} className="chat-source-card">
                <span className="chat-source-number" aria-hidden="true">{i + 1}</span>
                <div className="chat-source-body">
                  <p className="chat-source-title">{s.title}</p>
                  <p className="meta">{[s.tid, s.creator, s.institution, s.licence].filter(Boolean).join(' · ')}</p>
                  <p className="chat-source-links">
                    {s.appPath && <a href={`#${s.appPath}`}>{t('chat.openInApp')}</a>}
                    <a href={s.sourceUrl} target={newTab} rel="noreferrer">
                      {t('source.link')} <IconExternal />
                    </a>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
      {web.length > 0 && (
        <section aria-label={t('chat.webSources')}>
          <h3 className="chat-sources-heading">{t('chat.webSources')}</h3>
          <ul className="chat-source-list is-web">
            {web.map((w) => (
              <li key={w.url} className="chat-source-card">
                <a href={w.url} target={newTab} rel="noreferrer noopener">
                  <span className="chat-source-title">{w.title}</span>
                  <span className="meta chat-source-host">{hostOf(w.url)} <IconExternal /></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
