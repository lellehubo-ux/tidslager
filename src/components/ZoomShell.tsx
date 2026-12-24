import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../i18n/t';
import { premium } from '../profile/look';
import { IconClose, IconExpand, IconMinus, IconPlus, IconReset } from './icons';

interface Props {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  /** The TransformComponent with the image (and marks). */
  children: ReactNode;
  /** Source line shown in full screen (hard rule 1: creator, institution and link stay visible). */
  caption?: ReactNode;
  /** Premium only: a floating control on the map, e.g. "Visa var jag är". */
  actions?: ReactNode;
}

const HINT_KEY = 'tidslager.zoomHintShown';
const HINT_MS = 5000;

// Shared frame of every zoomable map: CatalogImage, PinnedMap and OverlayMap.
// Plain look (enkel): three text buttons above the map and the pinch hint below, exactly as in enkel-v1.0.
// Premium look: the map edge to edge, round icon buttons on the map, full screen with a source line, and the hint once per session.
export function ZoomShell(props: Props) {
  if (!premium) {
    return (
      <div className="zoom-view">
        <div className="zoom-controls">
          <button type="button" className="action-button" onClick={() => props.zoomIn()}>{t('zoom.in')}</button>
          <button type="button" className="action-button" onClick={() => props.zoomOut()}>{t('zoom.out')}</button>
          <button type="button" className="action-button" onClick={() => props.reset()}>{t('zoom.reset')}</button>
        </div>
        {props.children}
        <p className="meta">{t('zoom.hint')}</p>
      </div>
    );
  }
  return <PremiumShell {...props} />;
}

function useHintOnce(): boolean {
  const [visible, setVisible] = useState(() => {
    try {
      if (sessionStorage.getItem(HINT_KEY)) return false;
      sessionStorage.setItem(HINT_KEY, '1');
    } catch {
      // Storage refused (private mode): show the hint each time, it hides itself anyway.
    }
    return true;
  });
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [visible]);
  return visible;
}

function PremiumShell({ zoomIn, zoomOut, reset, children, caption, actions }: Props) {
  const view = useRef<HTMLDivElement | null>(null);
  const [full, setFull] = useState(false);
  const hint = useHintOnce();

  const close = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);

  const open = () => {
    setFull(true);
    // The fixed layer works on its own; the Fullscreen API also hides the browser bars where it exists (not on iPhone).
    const el = view.current;
    if (el?.requestFullscreen) void el.requestFullscreen().catch(() => undefined);
  };

  useEffect(() => {
    if (!full) return;
    document.documentElement.classList.add('map-fullscreen-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    // Leaving the browser's full screen (Esc, system back) closes the layer too.
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.documentElement.classList.remove('map-fullscreen-open');
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onChange);
    };
  }, [full, close]);

  // The frame changes size, so the map starts again from its whole view. The library hands out a new
  // reset function on every render, so it is read through a ref and the effect runs only when `full` changes.
  const resetRef = useRef(reset);
  resetRef.current = reset;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    resetRef.current();
  }, [full]);

  return (
    <div
      ref={view}
      className={`zoom-view${full ? ' is-fullscreen' : ''}`}
      role={full ? 'dialog' : undefined}
      aria-modal={full ? true : undefined}
      aria-label={full ? t('map.fullscreenLabel') : undefined}
    >
      <div className="map-stage">
        {children}
        <div className="map-controls" role="group" aria-label={t('map.tools')}>
          <button type="button" className="icon-button" onClick={() => zoomIn()} aria-label={t('zoom.in')}><IconPlus /></button>
          <button type="button" className="icon-button" onClick={() => zoomOut()} aria-label={t('zoom.out')}><IconMinus /></button>
          <button type="button" className="icon-button" onClick={() => reset()} aria-label={t('zoom.reset')}><IconReset /></button>
          {full ? (
            <button type="button" className="icon-button" onClick={close} aria-label={t('map.close')}><IconClose /></button>
          ) : (
            <button type="button" className="icon-button" onClick={open} aria-label={t('map.fullscreen')}><IconExpand /></button>
          )}
        </div>
        {actions && <div className="map-actions">{actions}</div>}
        {hint && <p className="map-hint" aria-hidden="true">{t('zoom.hint')}</p>}
      </div>
      {full && caption && <div className="map-caption">{caption}</div>}
    </div>
  );
}
