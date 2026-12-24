import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { zoomUrl } from '../config';
import type { CssMatrix } from '../georef/overlay';
import { ZoomShell } from './ZoomShell';

interface Layer {
  zoom: string;
  width: number;
  height: number;
  alt: string;
}

interface Props {
  base: Layer;
  overlay: Layer;
  /** Places overlay pixels on base pixels (src/georef/overlay.ts). */
  matrix: CssMatrix;
  /** 0 = only the base map, 1 = only the overlay where it covers the base. */
  opacity: number;
  /** Source line for the full-screen map (premium look). */
  caption?: ReactNode;
  /** Floating control on the map (premium look), e.g. the fade slider. */
  actions?: ReactNode;
}

// Two zoom images in the base image's pixel frame. The stage is laid out at the base image's full size and
// scaled down to the box, so the overlay matrix can stay in plain image pixels.
export function OverlayMap({ base, overlay, matrix, opacity, caption, actions }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const [boxWidth, setBoxWidth] = useState(0);

  // The stage is absolutely positioned, so the box has no width of its own inside the zoom content.
  // Measure the surrounding zoom view instead (the library's frame shrinks to its content) and give the box an explicit width (capped so a tall map fits the screen).
  useEffect(() => {
    const frame = box.current?.closest('.zoom-view');
    if (!(frame instanceof HTMLElement)) return;
    const measure = () => {
      // In full screen (premium) the map may use the whole stage height instead of 70 % of the window.
      const stage = frame.querySelector('.map-stage');
      const tall = frame.classList.contains('is-fullscreen') && stage ? stage.clientHeight : window.innerHeight * 0.7;
      setBoxWidth(Math.min(frame.clientWidth, tall * (base.width / base.height)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [base.width, base.height]);
  const scale = boxWidth / base.width;

  return (
    <TransformWrapper minScale={1} maxScale={8} doubleClick={{ disabled: true }} wheel={{ activationKeys: ['Control'] }}>
      {({ zoomIn, zoomOut, resetTransform }) => (
        <ZoomShell zoomIn={zoomIn} zoomOut={zoomOut} reset={resetTransform} caption={caption} actions={actions}>
          <TransformComponent wrapperClass="zoom-frame" contentClass="zoom-content">
            <div
              ref={box}
              className="overlay-map"
              style={{ width: boxWidth, height: boxWidth * (base.height / base.width) }}
            >
              <div
                className="overlay-stage"
                style={{ width: base.width, height: base.height, transform: `scale(${scale})` }}
              >
                <img src={zoomUrl(base.zoom)} alt={base.alt} crossOrigin="anonymous" draggable={false} />
                <img
                  className="overlay-layer"
                  src={zoomUrl(overlay.zoom)}
                  alt={overlay.alt}
                  crossOrigin="anonymous"
                  draggable={false}
                  style={{ width: overlay.width, height: overlay.height, transform: `matrix(${matrix.join(',')})`, opacity }}
                />
              </div>
            </div>
          </TransformComponent>
        </ZoomShell>
      )}
    </TransformWrapper>
  );
}
