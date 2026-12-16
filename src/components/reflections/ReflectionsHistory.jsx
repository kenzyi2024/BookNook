import { Feather } from 'lucide-react';
import { isDue, nextDueAt } from '../../lib/reflections';
import { fmtDate } from '../../lib/format';
import Section from '../ui/Section';
import Button from '../ui/Button';
import { Reflection } from '../journal/Entries';

/**
 * A book's reflections: the questions asked over time, the answers, and any
 * later thoughts. Newest first. Hidden until the book has one, or one is coming.
 */
export default function ReflectionsHistory({ book, onUpdate, onReflect }) {
  // Keep each answer's original index, which adding a later thought needs.
  const answers = (book.reflection?.answers || []).map((answer, index) => ({ answer, index })).reverse();
  const ready = isDue(book);
  const next = nextDueAt(book);
  if (!answers.length && !ready && !next) return null;

  return (
    <Section
      title="Looking back"
      lead={ready ? 'There’s a question waiting about this book.' : next ? `The next question comes on ${fmtDate(next)}.` : undefined}
    >
      {ready && onReflect && <Button onClick={onReflect} className="mb-5"><Feather size={15} /> Reflect now</Button>}
      <div className="space-y-8">
        {answers.map(({ answer, index }) => (
          <Reflection key={index} book={book} item={answer} index={index} onUpdate={onUpdate} source={<span className="text-sm text-stone-600">{fmtDate(answer.date)}</span>} />
        ))}
      </div>
    </Section>
  );
}
