import { useRef, type ReactNode, type PointerEvent } from 'react';
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchContentRef } from 'react-zoom-pan-pinch';
import { zoomUrl } from '../config';
import { ZoomShell } from './ZoomShell';

interface Props {
  zoom: string;
  width: number;
  height: number;
  alt: string;
  /** Marks drawn on the image, positioned with pinStyle so they follow pan and zoom. */
  children?: ReactNode;
  /** A tap (not a drag) on the image, in image pixels; `imagePxPerScreenPx` converts a touch radius on screen. */
  onImageTap?: (px: number, py: number, imagePxPerScreenPx: number) => void;
  wrapperRef?: React.Ref<ReactZoomPanPinchContentRef>;
  /** Source line for the full-screen map (premium look). */
  caption?: ReactNode;
  /** Floating control on the map (premium look), e.g. "Visa var jag är". */
  actions?: ReactNode;
}

// A pointer that moves further than this between down and up was panning, not tapping.
const TAP_SLOP_PX = 6;

// Zoom image with marks on top (georeferencing). The box keeps the image's aspect ratio, so a mark
// at a percentage of the box sits on the same image pixel at every zoom level.
export function PinnedMap({ zoom, width, height, alt, children, onImageTap, wrapperRef, caption, actions }: Props) {
  const down = useRef<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement | null>(null);

  const onPointerDown = (e: PointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = down.current;
    down.current = null;
    if (!onImageTap || !start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > TAP_SLOP_PX) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onImageTap(((e.clientX - rect.left) / rect.width) * width, ((e.clientY - rect.top) / rect.height) * height, width / rect.width);
  };

  return (
    <TransformWrapper
      ref={wrapperRef}
      minScale={1}
      maxScale={8}
      doubleClick={{ disabled: true }}
      wheel={{ activationKeys: ['Control'] }}
      // .pin and .georef-mark divide by --map-scale, so they keep their size on screen at every zoom.
      onTransform={(_, state) => box.current?.style.setProperty('--map-scale', String(state.scale))}
    >
      {({ zoomIn, zoomOut, resetTransform }) => (
        <ZoomShell zoomIn={zoomIn} zoomOut={zoomOut} reset={resetTransform} caption={caption} actions={actions}>
          <TransformComponent wrapperClass="zoom-frame" contentClass="zoom-content">
            <div
              ref={box}
              className="pinned-map"
              // --map-ratio lets the full-screen layer widen the box to the whole screen height (premium.css).
              style={{ aspectRatio: `${width} / ${height}`, maxWidth: `calc(70dvh * ${width / height})`, ['--map-ratio' as string]: width / height }}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
            >
              <img src={zoomUrl(zoom)} alt={alt} crossOrigin="anonymous" draggable={false} />
              {children}
            </div>
          </TransformComponent>
        </ZoomShell>
      )}
    </TransformWrapper>
  );
}

/** Style that places a mark's centre on an image pixel; `radiusPx` gives it a size in image pixels. */
export function pinStyle(px: number, py: number, width: number, height: number, radiusPx?: number): React.CSSProperties {
  const style: React.CSSProperties = { left: `${(px / width) * 100}%`, top: `${(py / height) * 100}%` };
  // Percentages in width refer to the box width and in height to the box height, so each gets its own divisor.
  if (radiusPx !== undefined) {
    style.width = `${((2 * radiusPx) / width) * 100}%`;
    style.height = `${((2 * radiusPx) / height) * 100}%`;
  }
  return style;
}
