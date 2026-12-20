import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import Button from '../ui/Button';
import ReadingTimer from '../book/ReadingTimer';
import { useSitting } from '../../hooks/useSitting';
import { clock, elapsed, loadTimer, pause, saveTimer, start } from '../../lib/timer';

/** The timer for the book in hand, on the nook's page. Saving a sitting opens the full one. */
export default function HomeTimer({ book, onUpdate }) {
  const [timer, setTimer] = useState(() => loadTimer(book._id));
  const [now, setNow] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);
  const log = useSitting(book, onUpdate);
  const running = Boolean(timer.startedAt);
  const seconds = Math.floor(elapsed(timer, now) / 1000);

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  const change = (next) => {
    setNow(Date.now());
    setTimer(next);
    saveTimer(book._id, next);
  };
  const close = () => {
    setSaving(false);
    setNow(Date.now());
    setTimer(loadTimer(book._id));
  };

  return (
    <section aria-labelledby="timer-home">
      <h2 id="timer-home" className="text-2xl">Reading timer</h2>
      <p role="timer" aria-live="off" className="bn-typed text-[4.5rem] md:text-[5.5rem] leading-none tracking-[-0.04em] tabular-nums mt-2 mb-3">{clock(seconds)}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={() => change(running ? pause(timer) : start(timer))}>
          {running ? <Pause size={19} /> : <Play size={19} />} {running ? 'Pause' : seconds ? 'Keep reading' : 'Start reading'}
        </Button>
        {seconds > 0 && <Button size="lg" variant="soft" onClick={() => setSaving(true)}>Save this sitting</Button>}
      </div>
      {saving && <ReadingTimer book={book} onClose={close} onLog={log} />}
    </section>
  );
}
