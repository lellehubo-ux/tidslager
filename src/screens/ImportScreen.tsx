import { useEffect, useState, type ChangeEvent } from 'react';
import { t, tCount } from '../i18n/t';
import { errorName, isPersisted } from '../personal/db';
import { importFiles, removeAll, storedCounts, type ImportReport, type StoredCounts } from '../personal/importFiles';

type Phase = { step: 'idle' } | { step: 'saving' } | { step: 'done'; report: ImportReport } | { step: 'error' };

// Hidden import page (/#/import, SPEC §6): not linked from the app. Lelle picks the files from private/ on the
// recipient's device. The page shows counts only, never names or text from the files.
export function ImportScreen() {
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [stored, setStored] = useState<StoredCounts | undefined>();
  const [persisted, setPersisted] = useState<boolean | undefined>();

  const refresh = async () => {
    try {
      setStored(await storedCounts());
    } catch (error) {
      console.error('Could not count the stored data:', errorName(error));
    }
    setPersisted(await isPersisted());
  };

  useEffect(() => {
    void refresh();
  }, []);

  const onChoose = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    if (files.length === 0) return;
    setPhase({ step: 'saving' });
    try {
      const report = await importFiles(files);
      setPhase({ step: 'done', report });
    } catch (error) {
      console.error('Import failed:', errorName(error));
      setPhase({ step: 'error' });
    }
    await refresh();
  };

  return (
    <div className="import">
      <p>{t('import.intro')}</p>
      <label className="action-button file-button">
        {t('import.choose')}
        <input type="file" multiple onChange={onChoose} disabled={phase.step === 'saving'} />
      </label>

      <div role="status" aria-live="polite">
        {phase.step === 'saving' && <p>{t('import.saving')}</p>}
        {phase.step === 'error' && <p className="image-error">{t('import.error')}</p>}
        {phase.step === 'done' && <ReportView report={phase.report} />}
      </div>

      <h2>{t('import.stored.heading')}</h2>
      {stored ? (
        <ul className="import-counts">
          <li>{tCount('import.persons', 'import.persons.one', stored.persons)}</li>
          <li>{tCount('import.places', 'import.places.one', stored.places)}</li>
          <li>{tCount('import.attachments', 'import.attachments.one', stored.attachments)}</li>
          {stored.missing > 0 && <li>{tCount('import.missing', 'import.missing.one', stored.missing)}</li>}
        </ul>
      ) : (
        <p>{t('data.loading')}</p>
      )}
      <p>{t(persisted === true ? 'import.persisted.yes' : persisted === false ? 'import.persisted.no' : 'import.persisted.unknown')}</p>
      {stored && stored.persons + stored.places + stored.attachments > 0 && <RemoveAll onRemoved={refresh} />}
    </div>
  );
}

// Two steps instead of a popup (enkel: no dialogs): the first button only shows the second.
function RemoveAll({ onRemoved }: { onRemoved: () => Promise<void> }) {
  const [step, setStep] = useState<'ask' | 'confirm' | 'removing' | 'error'>('ask');

  const remove = async () => {
    setStep('removing');
    try {
      await removeAll();
      setStep('ask');
    } catch (error) {
      console.error('Could not remove the stored data:', errorName(error));
      setStep('error');
    }
    await onRemoved();
  };

  return (
    <div className="remove-all">
      {step === 'ask' && (
        <button type="button" className="action-button" onClick={() => setStep('confirm')}>
          {t('import.remove')}
        </button>
      )}
      {step === 'confirm' && (
        <>
          <p>{t('import.remove.confirm')}</p>
          <div className="button-row">
            <button type="button" className="action-button danger-button" onClick={remove}>
              {t('import.remove.yes')}
            </button>
            <button type="button" className="action-button" onClick={() => setStep('ask')}>
              {t('import.remove.no')}
            </button>
          </div>
        </>
      )}
      {step === 'removing' && <p role="status">{t('import.remove.working')}</p>}
      {step === 'error' && <p className="image-error">{t('import.remove.error')}</p>}
    </div>
  );
}

function ReportView({ report }: { report: ImportReport }) {
  return (
    <div className="import-report">
      <p>{t('import.done')}</p>
      <ul className="import-counts">
        {report.persons !== undefined && <li>{t('import.saved.persons', { count: report.persons })}</li>}
        {!!report.removed && <li>{tCount('import.removed', 'import.removed.one', report.removed)}</li>}
        {report.places !== undefined && <li>{t('import.saved.places', { count: report.places })}</li>}
        {report.attachments > 0 && <li>{t('import.saved.attachments', { count: report.attachments })}</li>}
        {!!report.skipped && <li>{tCount('import.skipped', 'import.skipped.one', report.skipped)}</li>}
        {report.unreadable.map((name) => (
          <li key={name}>{t('import.unreadable', { name })}</li>
        ))}
      </ul>
    </div>
  );
}
