import { motion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { MOTION } from '../theme';

interface ModalProps {
  children: ReactNode;
  /** Without onClose the dialog can only be left through its own buttons. */
  onClose?: () => void;
  /** Accessible name of the dialog. */
  label?: string;
  /** Layout variant: 'wide' for content-heavy dialogs (how-to). */
  size?: 'default' | 'wide' | 'narrow';
  className?: string;
}

export function Modal({ children, onClose, label, size = 'default', className }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Focus moves into the dialog and returns to the opener when it closes; Escape closes.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>(
      '.modal-body button:not([disabled]), .modal-body [href], .modal-body input',
    );
    (first ?? ref.current)?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  // Tab stays inside the dialog: the page behind it must not be reachable (aria-modal).
  useEffect(() => {
    const onTab = (e: KeyboardEvent) => {
      const box = ref.current;
      if (e.key !== 'Tab' || !box) return;
      const items = [
        ...box.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input'),
      ].filter((el) => el.tabIndex >= 0);
      if (items.length === 0) return;
      const at = document.activeElement as HTMLElement | null;
      const inside = !!at && at !== box && box.contains(at);
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (inside && at !== edge) return;
      e.preventDefault();
      (e.shiftKey ? items[items.length - 1] : items[0]).focus();
    };
    window.addEventListener('keydown', onTab);
    return () => window.removeEventListener('keydown', onTab);
  }, []);
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: MOTION.base }}
      onClick={onClose}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`modal modal-${size}${className ? ` ${className}` : ''}`}
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={MOTION.spring}
        onClick={(e) => e.stopPropagation()}
      >
        {onClose && (
          <button className="modal-close" onClick={onClose} aria-label="Kapat" title="Kapat">
            <span aria-hidden>×</span>
          </button>
        )}
        <div className="modal-body">{children}</div>
      </motion.div>
    </motion.div>
  );
}
