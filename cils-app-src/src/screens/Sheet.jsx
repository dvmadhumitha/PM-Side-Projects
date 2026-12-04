/*
 * A panel that rises from the bottom of the screen for a short choice, such as
 * which deck to study. The choice is made right where the result shows, and
 * the rest of the screen stays where it was.
 *
 * Opening it is a step in the history, so the phone's back button (and Esc)
 * close it, like the task screen.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IconClose } from '../shell/icons.jsx';

export default function Sheet({ title, onClose, children }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const panelRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.history.pushState({ imSheet: true }, '');
    const onPop = () => onCloseRef.current();
    const onKey = (e) => {
      if (e.key === 'Escape') window.history.back();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    if (panelRef.current) panelRef.current.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      if (opener && opener.focus) opener.focus();
    };
  }, []);

  const close = () => window.history.back();

  // Drawn at the top of the app, not inside the screen that opened it: an
  // exercise is a layer of its own, and a sheet opened there must still rise
  // above the tab bar.
  const root = (typeof document !== 'undefined' && document.querySelector('.im-app')) || document.body;
  return createPortal(
    <div className="im-sheet-layer">
      <div className="im-sheet-backdrop" onClick={close} aria-hidden="true" />
      <div className="im-sheet" role="dialog" aria-modal="true" aria-label={title} ref={panelRef} tabIndex={-1}>
        <span className="im-sheet-grip" aria-hidden="true" />
        <div className="im-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="im-sheet-close" onClick={close} aria-label="Chiudi">
            <IconClose size={20} />
          </button>
        </div>
        <div className="im-sheet-body">{children}</div>
      </div>
    </div>,
    root,
  );
}
