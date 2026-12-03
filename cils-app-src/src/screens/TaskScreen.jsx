/*
 * The full-screen frame for one exercise: a photo with the title on it, the
 * exercise in a sheet that rises over the photo, and the main action pinned
 * at the bottom. It covers the tab bar so nothing competes with the task.
 *
 * Closing it is a "back" step, so Android's back button and the browser's
 * back button both close the task instead of leaving the section.
 *
 * `timer` ({ seconds, what, resetKey, done }) adds the optional clock (shell/timer.jsx):
 * its chip beside the photo's buttons, its bar at the top of the sheet. Checking
 * the exercise stops it: `done` here, or useTimerDone(checked) from inside.
 */
import { useEffect, useRef, useState } from 'react';
import { IconClose } from '../shell/icons.jsx';
import { TimerChip, TimerDoneProvider, TimerStrip, useExerciseTimer } from '../shell/timer.jsx';

export default function TaskScreen({ photo, overline, title, context, onClose, closeLabel, aside, footer, timer, children }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const scrollRef = useRef(null);
  const [done, setDone] = useState(false);
  const clock = useExerciseTimer({ ...timer, done: done || Boolean(timer && timer.done), enabled: Boolean(timer) });

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Back from a sheet opened over the task lands on this task's own step: stay.
    const step = `task-${Date.now()}-${Math.random()}`;
    window.history.pushState({ imTask: step }, '');
    const onPop = (event) => {
      if (event.state && event.state.imTask === step) return;
      onCloseRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  // A new exercise in the same frame starts at the top.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [title]);

  return (
    <div className="im-task" role="dialog" aria-modal="true" aria-label={title}>
      <div className="im-task-scroll" ref={scrollRef}>
        <header className="im-task-photo">
          <img src={photo} alt="" />
          <div className="im-scrim" aria-hidden="true" />
          <div className="im-task-bar">
            <button type="button" className="im-round static" onClick={() => window.history.back()} aria-label={closeLabel || 'Chiudi'}>
              <IconClose />
            </button>
            {timer ? (
              <div className="im-task-bar-end">
                {aside}
                <TimerChip timer={clock} />
              </div>
            ) : (
              aside
            )}
          </div>
          <div className="im-task-title">
            {overline && <span className="im-overline on-photo">{overline}</span>}
            <h1>{title}</h1>
            {context && <p>{context}</p>}
          </div>
        </header>
        <div className="im-task-sheet">
          {timer && <TimerStrip timer={clock} />}
          <TimerDoneProvider value={setDone}>{children}</TimerDoneProvider>
        </div>
      </div>
      {footer && <div className="im-task-footer">{footer}</div>}
    </div>
  );
}
