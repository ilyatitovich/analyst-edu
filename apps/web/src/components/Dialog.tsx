import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { useKeyboardLayer } from '../keyboard';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  placement?: 'center' | 'end';
  initialFocusRef?: RefObject<HTMLElement | null>;
  'aria-describedby'?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  className = '',
  placement = 'center',
  initialFocusRef,
  'aria-describedby': ariaDescribedBy,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const openerRef = useRef<Element | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useKeyboardLayer(open, onClose);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      openerRef.current = document.activeElement;
      if (!dialog.open) {
        dialog.showModal();
      }
      const focusTarget =
        initialFocusRef?.current ??
        dialog.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
      focusTarget?.focus();
      return;
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [open, initialFocusRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onNativeClose = () => {
      onCloseRef.current();
      const opener = openerRef.current;
      if (opener instanceof HTMLElement) {
        opener.focus();
      }
    };

    const onCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };

    dialog.addEventListener('close', onNativeClose);
    dialog.addEventListener('cancel', onCancel);
    return () => {
      dialog.removeEventListener('close', onNativeClose);
      dialog.removeEventListener('cancel', onCancel);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const placementClass =
    placement === 'end'
      ? 'dialog-drawer ms-auto me-0 mt-0 mb-0 h-full max-h-none w-full max-w-md rounded-none border-0 border-s'
      : 'dialog-center max-w-lg rounded-xl';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={ariaDescribedBy}
      className={[
        'border border-slate-200 bg-white p-0 text-slate-900 shadow-xl',
        placementClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="sr-only" id={titleId}>
          {title}
        </div>
        {open ? children : null}
      </div>
    </dialog>
  );
}
