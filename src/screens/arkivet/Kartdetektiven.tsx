import { useEffect, useMemo, useState } from 'react';
import { makeRound, type Round } from '../../arkivet/detective';
import { yearText } from '../../arkivet/maps';
import { ItemFacts } from '../../components/ItemFacts';
import { zoomUrl } from '../../config';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { haptic } from '../../nav/haptic';
import { t } from '../../i18n/t';
import type { ListItem } from '../../types';
import { KARTBOKEN_PATH } from './Kartboken';

// Kartdetektiven: a close-up of a map, three years to choose from, then the whole map with its sources.
// Nothing but the catalogue's own images and fields is shown. The score lives only while the screen is open.
export function Kartdetektiven() {
  const { state, retry } = useJson<ListItem[]>('kartor.json');
  return (
    <LoadState state={state} retry={retry}>
      {(items) => <Game items={items} />}
    </LoadState>
  );
}

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function Game({ items }: { items: ListItem[] }) {
  const [seed, setSeed] = useState(newSeed);
  const [guess, setGuess] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, played: 0 });
  const [ready, setReady] = useState(false);
  const round = useMemo(() => makeRound(items, seed), [items, seed]);
  if (!round) return <p>{t('detective.empty')}</p>;

  const choose = (id: number) => {
    if (guess !== null) return;
    setGuess(id);
    haptic(id === round.answer.id ? 'success' : 'error');
    setScore((s) => ({ right: s.right + (id === round.answer.id ? 1 : 0), played: s.played + 1 }));
  };
  const next = () => {
    setGuess(null);
    setReady(false);
    setSeed(newSeed());
  };

  return (
    <section>
      <p>{t('detective.intro')}</p>
      <Detail key={seed} round={round} onReady={setReady} />
      <p className="meta" role="status">
        {score.played > 0 && t('detective.score', { right: score.right, played: score.played })}
      </p>
      {ready && (
        <div className="detective-options" role="group" aria-label={t('detective.question')}>
          {round.options.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`action-button${guess !== null && m.id === round.answer.id ? ' is-answer' : ''}`}
              aria-pressed={guess === m.id}
              aria-disabled={guess !== null}
              onClick={() => choose(m.id)}
            >
              {/* Only the year: a full label such as "19 oktober 1916" would give the answer away. */}
              {String(m.year.from)}
            </button>
          ))}
        </div>
      )}
      {guess !== null && <Answer round={round} right={guess === round.answer.id} onNext={next} />}
    </section>
  );
}

type ImageStatus = 'loading' | 'ok' | 'failed';

// The detail is a CSS background, so the image is preloaded first: no empty box and no blind guess (SPEC §4).
function Detail({ round, onReady }: { round: Round; onReady: (ready: boolean) => void }) {
  const [status, setStatus] = useState<ImageStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const url = zoomUrl(round.answer.zoom as string);

  useEffect(() => {
    setStatus('loading');
    onReady(false);
    const image = new Image();
    image.onload = () => {
      setStatus('ok');
      onReady(true);
    };
    image.onerror = () => setStatus('failed');
    image.src = url;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [url, attempt, onReady]);

  if (status === 'failed') {
    return (
      <div className="image-error" role="alert">
        <p>{t('image.error')}</p>
        <button type="button" className="action-button" onClick={() => setAttempt((n) => n + 1)}>
          {t('action.retry')}
        </button>
      </div>
    );
  }
  if (status === 'loading') return <p role="status" className="detective-detail detective-loading">{t('detective.loading')}</p>;

  const { x, y, zoom } = round.focus;
  // background-position in % places the image so that the point (x, y) sits in the middle of the box.
  const position = (f: number) => `${((f * zoom - 0.5) / (zoom - 1)) * 100}%`;
  return (
    <div
      className="detective-detail"
      role="img"
      aria-label={t('detective.detail')}
      style={{ backgroundImage: `url(${url})`, backgroundSize: `${zoom * 100}%`, backgroundPosition: `${position(x)} ${position(y)}` }}
    />
  );
}

function Answer({ round, right, onNext }: { round: Round; right: boolean; onNext: () => void }) {
  const m = round.answer;
  return (
    <div className="detective-answer">
      <p role="alert" className={`detective-verdict ${right ? 'is-right' : 'is-wrong'}`}>{right ? t('detective.right', { year: yearText(m) }) : t('detective.wrong', { year: yearText(m) })}</p>
      <img className="catalog-image" src={m.thumb} alt="" />
      <h3>{m.title}</h3>
      <ItemFacts item={m} />
      <p>
        <a className="text-link" href={`#${KARTBOKEN_PATH}/${m.id}`}>
          {t('detective.open')}
        </a>
      </p>
      <button type="button" className="action-button is-primary" onClick={onNext}>
        {t('detective.next')}
      </button>
    </div>
  );
}
