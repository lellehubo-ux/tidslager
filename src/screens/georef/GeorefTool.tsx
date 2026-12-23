import { useEffect, useMemo, useState } from 'react';
import { PinnedMap, pinStyle } from '../../components/PinnedMap';
import { zoomUrl } from '../../config';
import { fitTransform, type GeoTransform } from '../../georef/transform';
import { t } from '../../i18n/t';
import type { GeorefFile, GeorefPoint } from '../../types';
import { PointForm } from './PointForm';

// Hidden developer tool (#/georef/<mapId>, dev server only): place and move control points on a zoom image
// and see each point's error at once. There is no server, so the result is copied as JSON into the repo.
export default function GeorefTool({ mapId }: { mapId: string }) {
  const [file, setFile] = useState<GeorefFile | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      const response = await fetch(`${import.meta.env.BASE_URL}data/georef/${mapId}.json`);
      if (response.ok) return setFile((await response.json()) as GeorefFile);
      // No file yet: start empty, with the size read from the zoom image itself.
      const image = new Image();
      image.onload = () =>
        setFile({ mapId: Number(mapId), image: { width: image.naturalWidth, height: image.naturalHeight }, points: [], updated: '' });
      image.src = zoomUrl(`${mapId}.jpg`);
    };
    load().catch((error: Error) => console.error('Georef tool load failed', error.name));
  }, [mapId]);

  const fit = useMemo((): GeoTransform | null => {
    if (!file) return null;
    try {
      return fitTransform(file.points, { method: file.method ?? 'auto' });
    } catch {
      return null;
    }
  }, [file]);

  if (!file) return <p role="status">{t('data.loading')}</p>;
  const { width, height } = file.image;
  const update = (points: GeorefPoint[]) => {
    setCopied(false);
    setFile({ ...file, points, updated: new Date().toISOString().slice(0, 10) });
  };
  const place = (px: number, py: number) => {
    if (selected === null) return;
    update(file.points.map((p, i) => (i === selected ? { ...p, px: Math.round(px), py: Math.round(py) } : p)));
  };
  const json = `${JSON.stringify(file, null, 2)}\n`;

  return (
    <section>
      <p>{t('georefTool.intro', { id: mapId })}</p>
      <p role="status">
        {fit
          ? t('georefTool.summary', {
              count: fit.pointCount,
              method: fit.method,
              rms: fit.rmsM.toFixed(1),
              max: fit.maxM.toFixed(1),
            })
          : t('georefTool.tooFew')}
      </p>
      <PinnedMap zoom={`${mapId}.jpg`} width={width} height={height} alt="" onImageTap={place}>
        {file.points.map((p, i) => (
          <span
            key={`${p.name}-${i}`}
            className={`georef-mark${i === selected ? ' is-selected' : ''}`}
            style={pinStyle(p.px, p.py, width, height)}
          />
        ))}
      </PinnedMap>
      <table className="georef-table">
        <tbody>
          {file.points.map((p, i) => (
            <tr key={`${p.name}-${i}`}>
              <td>{p.name}</td>
              <td>{`${p.px}, ${p.py}`}</td>
              <td>{fit ? t('georefTool.residual', { metres: Math.round(fit.residuals[i]?.m ?? 0) }) : ''}</td>
              <td>
                <button type="button" className="action-button" onClick={() => setSelected(i)}>
                  {i === selected ? t('georefTool.selected') : t('georefTool.select')}
                </button>{' '}
                <button
                  type="button"
                  className="action-button"
                  onClick={() => {
                    setSelected(null);
                    update(file.points.filter((_, j) => j !== i));
                  }}
                >
                  {t('georefTool.remove')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <PointForm
        onAdd={(point) => {
          // A new point starts in the middle of the image and is selected, so the next tap places it.
          update([...file.points, { ...point, px: Math.round(width / 2), py: Math.round(height / 2) }]);
          setSelected(file.points.length);
        }}
      />
      <h2>{t('georefTool.json')}</h2>
      <button
        type="button"
        className="action-button"
        onClick={async () => {
          await navigator.clipboard.writeText(json);
          setCopied(true);
        }}
      >
        {copied ? t('georefTool.copied') : t('georefTool.copy')}
      </button>
      <pre className="georef-json">{json}</pre>
    </section>
  );
}
