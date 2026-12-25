import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { t } from '../i18n/t';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

// A bottom sheet on phones, a side panel on desktop (DESIGN-V2 §5.3). Built on <dialog>, so focus stays inside,
// Esc closes it and the page behind is inert. "Klar" closes it too; there is no drag gesture to learn.
export function Sheet({ open, onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement | null>(null);
  // Unique per sheet, since a sheet can hold another (a walk stop holds "Om källan").
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const closed = () => onClose();
    dialog.addEventListener('close', closed);
    return () => dialog.removeEventListener('close', closed);
  }, [onClose]);

  // A tap on the dimmed backdrop (the dialog element itself, outside its content) closes the sheet.
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === ref.current) ref.current?.close();
  };

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={titleId} onClick={onClick}>
      <div className="sheet-inner">
        <div className="sheet-head">
          <span className="sheet-grabber" aria-hidden="true" />
          <h2 id={titleId} className="sheet-title">{title}</h2>
          <button type="button" className="text-button sheet-close" onClick={() => ref.current?.close()}>
            {t('sheet.close')}
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
