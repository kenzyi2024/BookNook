import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import { onAskForAi, setAiSetting } from '../../lib/ai';

/** Asks once, the first time an AI feature is used, before anything is sent. */
export default function AiPermission() {
  const [open, setOpen] = useState(false);
  const answer = useRef(null);

  useEffect(
    () => onAskForAi(() => new Promise((resolve) => { answer.current = resolve; setOpen(true); })),
    []
  );

  const reply = (yes) => {
    if (yes) setAiSetting(true); // "Not now" isn't remembered, so they can change their mind
    setOpen(false);
    answer.current?.(yes);
  };

  return (
    <ConfirmDialog
      open={open}
      title="Use AI for this?"
      message="Your library stays on this device. For AI features, BookNook sends only what that feature needs, such as book titles or the notes you ask it about, to an AI company (Groq) to write the answer. BookNook doesn’t keep a copy."
      confirmLabel="Allow AI"
      cancelLabel="Not now"
      onConfirm={() => reply(true)}
      onCancel={() => reply(false)}
    />
  );
}
