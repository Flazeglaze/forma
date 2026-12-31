import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Extra class on the sheet panel, e.g. "is-compact" for pickers. */
  panelClassName?: string;
}

export function Sheet({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  panelClassName,
}: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = 'sheet-title';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    // Capture the opener only when the dialog really opens. StrictMode re-runs
    // this effect after showModal() has already moved focus into the sheet.
    if (!dialog.open) {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    }
    // The panel unmounts on close, so return focus to the control that opened it.
    // Wait a frame: removing an open modal <dialog> resets focus to <body>
    // after React's cleanup runs, which would undo an immediate focus call.
    return () => {
      window.requestAnimationFrame(() => {
        const opener = openerRef.current;
        const active = document.activeElement;
        const nothingFocused = active === null || active === document.body;
        if (opener && opener.isConnected && nothingFocused) {
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className={`sheet-panel glass-panel${panelClassName ? ` ${panelClassName}` : ''}`}>
        <header className="sheet-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn ghost" onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
