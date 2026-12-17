/*
 * The frame for one exercise, inside the app: the tab bar stays visible below
 * it, so you always see where you are. At the top a back arrow, the optional
 * clock and EN; then the exercise's photo as a short strip with its title;
 * the main action sits just above the tab bar.
 *
 * Closing it is a "back" step, so Android's back button and the browser's
 * back button both close the task instead of leaving the section.
 *
 * `timer` ({ seconds, what, resetKey, done }) adds the optional clock (shell/timer.jsx).
 * Checking the exercise stops it: `done` here, or useTimerDone(checked) from inside.
 * `strip={false}` keeps the title without the photo, for exercises that need the room.
 * `titleEn` is the title's English when it is known, so EN needs no translation.
 */
import { useEffect, useRef, useState } from 'react';
import { En, EnToggle } from '../shell/english.jsx';
import { IconBack } from '../shell/icons.jsx';
import { TimerChip, TimerDoneProvider, TimerStrip, useExerciseTimer } from '../shell/timer.jsx';

export default function TaskScreen({ photo, title, titleEn, context, onClose, closeLabel, aside, footer, timer, strip = true, children }) {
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

  // A new exercise in the same frame starts at the top. Not on the first
  // showing: the exercise may already have scrolled to where you left off.
  const firstShowing = useRef(true);
  useEffect(() => {
    if (firstShowing.current) {
      firstShowing.current = false;
      return;
    }
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [title]);

  return (
    <section className={`im-task${footer ? ' with-footer' : ''}`} aria-label={title}>
      <div className="im-task-scroll" ref={scrollRef}>
        <div className="im-task-inner">
          <div className="im-task-top">
            <button type="button" className="im-task-back" onClick={() => window.history.back()} aria-label={closeLabel || 'Indietro'}>
              <IconBack />
            </button>
            <span className="im-task-fill" />
            {aside}
            {timer && <TimerChip timer={clock} />}
            <EnToggle />
          </div>
          {photo && strip ? (
            <div className="im-task-strip">
              <img src={photo} alt="" />
              <h1>{title}</h1>
            </div>
          ) : (
            <h1 className="im-task-h1">{title}</h1>
          )}
          <En it={title} en={titleEn} className="im-task-en" />
          {context && <p className="im-task-context">{context}</p>}
          <div className="im-task-sheet">
            {timer && <TimerStrip timer={clock} />}
            <TimerDoneProvider value={setDone}>{children}</TimerDoneProvider>
          </div>
        </div>
      </div>
      {footer && <div className="im-task-footer">{footer}</div>}
    </section>
  );
}
