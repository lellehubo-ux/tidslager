import { t } from '../i18n/t';
import { IconDevice, IconLocate } from './icons';

// Small tag saying what a branch uses: the location, or data kept only on this device.
export function NeedsTag({ needs }: { needs: 'location' | 'device' }) {
  return (
    <span className="tag">
      {needs === 'location' ? <IconLocate /> : <IconDevice />}
      {needs === 'location' ? t('needs.location') : t('needs.device')}
    </span>
  );
}
