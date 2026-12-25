import { useEffect, useRef, useState } from 'react';
import { ItemLookup } from '../../components/ItemLookup';
import { ListItemSeries } from '../../components/ListItemSeries';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { streetAt } from '../../har/reverseGeocode';
import { t, type StringKey } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { findStreet } from '../../personal/places';
import { profile } from '../../profile';
import type { StreetIndexEntry } from '../../types';
import { StreetAlbum } from '../mitt/StreetAlbum';
import { StreetPicker } from './StreetPicker';

export const BILDER_HARIFRAN_PATH = '/har/bilder-harifran';

// Bilder härifrån (SPEC §3): position → street name → the street's album. bilder-harifran/<slug>/<itemId>.
// The position itself never reaches the route; only the street slug does.
export function BilderHarifran({ rest }: { rest: string[] }) {
  const { state, retry } = useJson<StreetIndexEntry[]>('gator/index.json');
  const [slug, itemId] = rest;
  return (
    <LoadState state={state} retry={retry}>
      {(streets) => {
        if (!slug) return <Start streets={streets} />;
        if (itemId) {
          const files = [`${slug}.json`];
          return (
            <ListItemSeries dir="gator" files={files} id={Number(itemId)} base={`${BILDER_HARIFRAN_PATH}/${encodeURIComponent(slug)}`}>
              <ItemLookup dir="gator" files={files} id={Number(itemId)} />
            </ListItemSeries>
          );
        }
        return <Album streets={streets} slug={slug} />;
      }}
    </LoadState>
  );
}

function Start({ streets }: { streets: StreetIndexEntry[] }) {
  useRestoreScroll(BILDER_HARIFRAN_PATH.slice(1));
  const canLocate = profile.features.geolocation && 'geolocation' in navigator;
  return (
    <div>
      {canLocate && <PositionFinder streets={streets} />}
      <StreetPicker streets={streets} base={BILDER_HARIFRAN_PATH} />
    </div>
  );
}

function Album({ streets, slug }: { streets: StreetIndexEntry[]; slug: string }) {
  const base = `${BILDER_HARIFRAN_PATH}/${encodeURIComponent(slug)}`;
  const memoryKey = `${BILDER_HARIFRAN_PATH.slice(1)}/${slug}`;
  useRestoreScroll(memoryKey);
  if (!streets.some((s) => s.slug === slug)) return <p>{t('har.notFound')}</p>;
  return <StreetAlbum slug={slug} base={base} memoryKey={memoryKey} heading />;
}

type Finding =
  | { step: 'idle' }
  | { step: 'locating' }
  | { step: 'naming' }
  | { step: 'notInCatalogue'; road: string }
  | { step: 'noStreet' }
  | { step: 'error'; message: StringKey };

const POSITION_ERRORS: Record<number, StringKey> = {
  1: 'har.error.denied',
  2: 'har.error.unavailable',
  3: 'har.error.timeout',
};

function PositionFinder({ streets }: { streets: StreetIndexEntry[] }) {
  const [finding, setFinding] = useState<Finding>({ step: 'idle' });
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const locate = () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setFinding({ step: 'locating' });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (current.signal.aborted) return;
        setFinding({ step: 'naming' });
        try {
          const road = await streetAt({ lat: coords.latitude, lon: coords.longitude }, current.signal);
          if (current.signal.aborted) return;
          if (!road) return setFinding({ step: 'noStreet' });
          const street = findStreet(streets, road);
          if (!street) return setFinding({ step: 'notInCatalogue', road });
          window.location.hash = `#${BILDER_HARIFRAN_PATH}/${encodeURIComponent(street.slug)}`;
        } catch (error) {
          if (current.signal.aborted) return;
          // Only the error type: a message could carry the request URL with the position.
          console.error('Reverse geocoding failed', (error as Error).name);
          setFinding({ step: 'error', message: 'har.error.network' });
        }
      },
      (error) => {
        if (!current.signal.aborted) setFinding({ step: 'error', message: POSITION_ERRORS[error.code] ?? 'har.error.unavailable' });
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  };

  const busy = finding.step === 'locating' || finding.step === 'naming';
  return (
    <section className="har-position">
      <p>{t('har.intro')}</p>
      <button type="button" className="action-button" onClick={locate} disabled={busy}>
        {t('har.locate')}
      </button>
      <p role="status" className="har-status">
        {finding.step === 'locating' && t('har.locating')}
        {finding.step === 'naming' && t('har.naming')}
        {finding.step === 'noStreet' && t('har.noStreet')}
        {finding.step === 'notInCatalogue' && t('har.notInCatalogue', { street: finding.road })}
        {finding.step === 'error' && t(finding.message)}
      </p>
      <p className="meta">
        {t('har.attribution.before')}
        <a
          className="text-link"
          href="https://www.openstreetmap.org/copyright"
          target={profile.features.externalLinksInNewTab ? '_blank' : undefined}
          rel="noreferrer"
        >
          {t('har.attribution.link')}
        </a>
        {t('har.attribution.after')}
      </p>
    </section>
  );
}
