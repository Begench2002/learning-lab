import { X } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export function StudyPanel({
  title,
  onClose,
  children,
  focusOnOpen,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  focusOnOpen: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1100px)').matches);

  useLayoutEffect(() => {
    const media = window.matchMedia('(max-width: 1100px)');
    const update = () => setNarrow(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useLayoutEffect(() => {
    // Native modality keeps keyboard focus inside the sheet, including after rotation.
    const sheet = dialog.current;
    sheet?.showModal();
    if (focusOnOpen) close.current?.focus();
    return () => sheet?.close();
  }, [narrow, focusOnOpen]);

  const body = (
    <>
      <div className="panel-heading">
        <h2 className="text-xl">{title}</h2>
        <button
          ref={close}
          className="icon-button"
          aria-label={`Close ${title.toLowerCase()}`}
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </>
  );
  return narrow ? (
    <dialog className="panel study-panel" aria-label={title} ref={dialog} onCancel={onClose}>
      {body}
    </dialog>
  ) : (
    <aside className="panel study-panel" aria-label={title}>
      {body}
    </aside>
  );
}
