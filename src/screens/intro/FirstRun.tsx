import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CARD_IMAGES } from '../../content/cardImages';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import { markIntroSeen } from './introSeen';
import { PictureSlide, WaysSlide } from './IntroSlides';

const TOTAL = 3;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// First-run intro of the premium look (DESIGN-V2 §9): three slides in a modal dialog. Buttons always work;
// swiping is optional. No location prompt and no private data, only public catalogue maps with their credit.
export function FirstRun({ onDone }: { onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const moved = useRef(false);

  const finish = () => {
    markIntroSeen();
    onDone();
  };

  useEffect(() => {
    const el = dialog.current;
    document.documentElement.classList.add('intro-open');
    if (el && !el.open && typeof el.showModal === 'function') el.showModal();
    // Start on the first heading, not on "Hoppa över": no focus ring on load, and a screen reader begins with the title.
    headings.current[0]?.focus({ preventScroll: true });
    return () => {
      document.documentElement.classList.remove('intro-open');
      if (el?.open) el.close();
    };
  }, []);

  // Focus follows the slide, so a screen reader hears each new heading.
  useEffect(() => {
    if (moved.current) headings.current[index]?.focus({ preventScroll: true });
  }, [index]);

  const go = (next: number) => {
    const target = Math.max(0, Math.min(TOTAL - 1, next));
    const el = track.current;
    moved.current = true;
    if (el) el.scrollTo({ left: target * el.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
    setIndex(target);
  };

  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const current = Math.round(el.scrollLeft / el.clientWidth);
    if (current !== index) setIndex(current);
  };

  const onKey = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'ArrowRight') go(index + 1);
    if (event.key === 'ArrowLeft') go(index - 1);
  };

  const geo = profile.features.geolocation;
  const last = index === TOTAL - 1;
  return (
    <dialog ref={dialog} className="intro" aria-label={t('intro.label')} onKeyDown={onKey}
      onCancel={(event) => { event.preventDefault(); finish(); }}>
      {!last && <button type="button" className="intro-skip text-button" onClick={finish}>{t('intro.skip')}</button>}
      <div className="intro-track" ref={track} onScroll={onScroll}>
        <PictureSlide index={0} ref={(el) => { headings.current[0] = el; }} imageId={CARD_IMAGES.arkivet ?? 0}
          title={t('intro.1.title')} text={t('intro.1.text')} />
        <PictureSlide index={1} ref={(el) => { headings.current[1] = el; }}
          imageId={(geo ? CARD_IMAGES['kartan-under-fotterna'] : CARD_IMAGES.tona) ?? 0}
          title={geo ? t('intro.2.title') : t('intro.2.altTitle')} text={geo ? t('intro.2.text') : t('modeLead.da-och-nu')} />
        <WaysSlide index={2} ref={(el) => { headings.current[2] = el; }} />
      </div>
      <div className="intro-foot">
        <p className="visually-hidden" aria-live="polite">{t('intro.progress', { n: index + 1, total: TOTAL })}</p>
        <div className="intro-dots" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, i) => <span key={i} className={i === index ? 'is-active' : undefined} />)}
        </div>
        <button type="button" className="action-button is-primary intro-next" onClick={() => (last ? finish() : go(index + 1))}>
          {last ? t('intro.start') : t('intro.next')}
        </button>
      </div>
    </dialog>
  );
}
