import { useState, type FormEvent } from 'react';
import { t } from '../../i18n/t';
import type { GeorefPoint } from '../../types';

type NewPoint = Omit<GeorefPoint, 'px' | 'py'>;

// Name, position and source of a new control point. The pixel is set afterwards by tapping the map.
export function PointForm({ onAdd }: { onAdd: (point: NewPoint) => void }) {
  const [name, setName] = useState('');
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [source, setSource] = useState('');

  const latNum = Number(lat);
  const lonNum = Number(lon);
  const valid = name.trim() !== '' && source.trim() !== '' && lat !== '' && lon !== '' &&
    Number.isFinite(latNum) && Number.isFinite(lonNum) && Math.abs(latNum) <= 90 && Math.abs(lonNum) <= 180;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onAdd({ name: name.trim(), lat: latNum, lon: lonNum, source: source.trim() });
    setName('');
    setLat('');
    setLon('');
    setSource('');
  };

  return (
    <form className="georef-form" onSubmit={submit}>
      <h2>{t('georefTool.add')}</h2>
      <label>
        {t('georefTool.name')}
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        {t('georefTool.lat')}
        <input inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} />
      </label>
      <label>
        {t('georefTool.lon')}
        <input inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} />
      </label>
      <label>
        {t('georefTool.source')}
        <input value={source} onChange={(e) => setSource(e.target.value)} />
      </label>
      <button type="submit" className="action-button" disabled={!valid}>
        {t('georefTool.add')}
      </button>
    </form>
  );
}
