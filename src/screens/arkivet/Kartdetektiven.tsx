import { useMemo, useState } from 'react';
import { makeRound, type Round } from '../../arkivet/detective';
import { yearText } from '../../arkivet/maps';
import { ItemFacts } from '../../components/ItemFacts';
import { zoomUrl } from '../../config';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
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
  const round = useMemo(() => makeRound(items, seed), [items, seed]);
  if (!round) return <p>{t('detective.empty')}</p>;

  const choose = (id: number) => {
    if (guess !== null) return;
    setGuess(id);
    setScore((s) => ({ right: s.right + (id === round.answer.id ? 1 : 0), played: s.played + 1 }));
  };
  const next = () => {
    setGuess(null);
    setSeed(newSeed());
  };

  return (
    <section>
      <p>{t('detective.intro')}</p>
      <Detail round={round} />
      <p className="meta" role="status">
        {score.played > 0 && t('detective.score', { right: score.right, played: score.played })}
      </p>
      <div className="detective-options" role="group" aria-label={t('detective.question')}>
        {round.options.map((m) => (
          <button
            key={m.id}
            type="button"
            className="action-button"
            aria-pressed={guess === m.id}
            disabled={guess !== null && guess !== m.id && m.id !== round.answer.id}
            onClick={() => choose(m.id)}
          >
            {yearText(m)}
          </button>
        ))}
      </div>
      {guess !== null && <Answer round={round} right={guess === round.answer.id} onNext={next} />}
    </section>
  );
}

function Detail({ round }: { round: Round }) {
  const { x, y, zoom } = round.focus;
  // background-position in % places the image so that the point (x, y) sits in the middle of the box.
  const position = (f: number) => `${((f * zoom - 0.5) / (zoom - 1)) * 100}%`;
  return (
    <div
      className="detective-detail"
      role="img"
      aria-label={t('detective.detail')}
      style={{
        backgroundImage: `url(${zoomUrl(round.answer.zoom as string)})`,
        backgroundSize: `${zoom * 100}%`,
        backgroundPosition: `${position(x)} ${position(y)}`,
      }}
    />
  );
}

function Answer({ round, right, onNext }: { round: Round; right: boolean; onNext: () => void }) {
  const m = round.answer;
  return (
    <div className="detective-answer">
      <p role="alert">{right ? t('detective.right', { year: yearText(m) }) : t('detective.wrong', { year: yearText(m) })}</p>
      <img className="catalog-image" src={m.thumb} alt="" />
      <h3>{m.title}</h3>
      <ItemFacts item={m} />
      <p>
        <a className="text-link" href={`#${KARTBOKEN_PATH}/${m.id}`}>
          {t('detective.open')}
        </a>
      </p>
      <button type="button" className="action-button" onClick={onNext}>
        {t('detective.next')}
      </button>
    </div>
  );
}
