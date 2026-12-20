import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Sheet from '../ui/Sheet';
import Button from '../ui/Button';
import Choice from '../ui/Choice';
import Section from '../ui/Section';
import Decoration, { decorName } from './Decoration';
import { useToast } from '../ui/ToastProvider';
import { ACCESSORIES } from '../../lib/gadgetArt';
import { FRAMES } from '../../lib/gadgets';
import { fileToDataUrl } from '../../lib/image';
import { addDecor, moveDecor, placeOf } from '../../lib/decor';

/**
 * Plants, trinkets and framed photos among the books. `books` are in the order
 * they stand on the shelf; `onChange` saves the whole list of decorations.
 * `pickedId` opens on one of them.
 */
export default function Decorate({ decor, books, pickedId = null, onChange, onClose }) {
  const toast = useToast();
  const [picked, setPicked] = useState(pickedId);
  const latest = useRef(decor);
  useEffect(() => { latest.current = decor; }, [decor]);
  const ordered = [...decor].sort((a, b) => placeOf(a, books.length) - placeOf(b, books.length));
  const item = decor.find((g) => g._id === picked);
  const place = item ? placeOf(item, books.length) : 0;

  const save = async (next) => {
    try {
      await onChange(next);
      return true;
    } catch (err) {
      toast.error(err.message || 'Couldn’t save that.');
      return false;
    }
  };
  const add = async (thing) => {
    const next = addDecor(decor, thing, books.length);
    if (!(await save(next))) return false;
    setPicked(next.at(-1)._id);
    return true;
  };
  const remove = async () => {
    if (!(await save(decor.filter((g) => g !== item)))) return;
    setPicked(null);
    toast.success(`${decorName(item)} put away.`, 8000, { label: 'Undo', onClick: () => save([...latest.current, item]) });
  };
  const move = (to) => save(moveDecor(decor, item._id, to, books.length));

  return (
    <Sheet label="Decorate your shelf" onClose={onClose}>
      <h2 className="font-display font-semibold text-3xl leading-tight pr-12 mb-7">Decorate your shelf</h2>
      <div className="space-y-10 pb-4">
        {decor.length > 0 && (
          <Section title="On your shelf" lead={item ? undefined : 'Tap one to move it or put it away.'}>
            <div className="flex items-end gap-5 px-3 pt-4 overflow-x-auto">
              {ordered.map((g) => (
                <button
                  key={g._id}
                  type="button"
                  aria-pressed={g._id === picked}
                  aria-label={decorName(g)}
                  onClick={() => setPicked(g._id === picked ? null : g._id)}
                  className={`shrink-0 min-w-14 flex items-end justify-center rounded-t-lg px-1 pt-1 ${g._id === picked ? 'bg-brand-100' : ''}`}
                >
                  <Decoration item={g} className="h-20" />
                </button>
              ))}
            </div>
            <div className="bn-ledge" aria-hidden="true" />
            {item && (
              <div className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-3">
                <label className="block min-w-0 basis-full sm:basis-auto sm:flex-1">
                  <span className="block text-sm font-semibold text-ink mb-1.5">{decorName(item)} stands</span>
                  <select value={place} onChange={(e) => move(Number(e.target.value))} className="w-full truncate bg-transparent border-b-[1.5px] border-ink rounded-none pl-1 pr-2 py-2.5 text-sm font-semibold text-ink">
                    {books.map((b, i) => <option key={b._id} value={i}>before {b.title}</option>)}
                    <option value={books.length}>after the last book</option>
                  </select>
                </label>
                <Button variant="soft" className="w-11 h-11 !p-0" aria-label="Move left" disabled={place === 0} onClick={() => move(place - 1)}><ArrowLeft size={18} /></Button>
                <Button variant="soft" className="w-11 h-11 !p-0" aria-label="Move right" disabled={place === books.length} onClick={() => move(place + 1)}><ArrowRight size={18} /></Button>
                <Button variant="ghost" className="min-h-11" onClick={remove}>Put it away</Button>
              </div>
            )}
          </Section>
        )}

        <Section title="Add something" lead="Tap one to stand it near the start of your shelf.">
          {[ACCESSORIES.slice(0, 3), ACCESSORIES.slice(3)].map((row) => (
            <div key={row[0].id} className="bn-labeled-shelf gap-x-4 px-3 mt-5" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <div className="bn-ledge -mx-3" aria-hidden="true" />
              {row.map((a, i) => (
                <button key={a.id} type="button" onClick={() => add({ type: 'plant', variant: a.id })} style={{ gridColumn: i + 1 }} className="group min-w-0">
                  <span className="self-end justify-self-center"><Decoration item={{ type: 'plant', variant: a.id }} className="h-20" /></span>
                  <span />
                  <span className="block pt-2 text-center text-sm font-semibold text-ink group-hover:underline underline-offset-4">{a.label}</span>
                </button>
              ))}
            </div>
          ))}
        </Section>

        <Section title="Frame a photo"><PhotoFrame onAdd={add} /></Section>
      </div>
    </Sheet>
  );
}

function PhotoFrame({ onAdd }) {
  const toast = useToast();
  const [image, setImage] = useState('');
  const [frame, setFrame] = useState('classic');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImage(await fileToDataUrl(file, 600, 0.82));
    } catch (err) {
      toast.error(err.message);
    }
  };
  const add = async () => {
    setBusy(true);
    if (await onAdd({ type: 'photo', image, frame, caption: caption.trim() })) {
      setImage('');
      setCaption('');
    }
    setBusy(false);
  };
  const picker = (
    <label className="inline-flex items-center min-h-11 px-4 rounded-full border border-brand-200 bg-brand-50 text-brand-700 text-sm font-semibold cursor-pointer hover:bg-brand-100 focus-within:outline-2 outline-brand-500 outline-offset-2">
      {image ? 'Choose another' : 'Choose a photo'}
      <input type="file" accept="image/*" className="sr-only" onChange={onFile} />
    </label>
  );

  if (!image) return <><p className="text-stone-600 mb-3 max-w-prose">A pet, a place, someone you love. It stays on this device with your books.</p>{picker}</>;
  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
      <Decoration item={{ type: 'photo', image, frame }} className="h-36" />
      <div className="min-w-0 flex-1 basis-64 space-y-4">
        <Choice label="Frame" options={FRAMES.map((f) => [f.id, f.label])} value={frame} onChange={setFrame} />
        <label className="block">
          <span className="block text-sm font-semibold text-ink mb-1.5">What’s in it?</span>
          <input value={caption} maxLength={120} onChange={(e) => setCaption(e.target.value)} placeholder="You can leave this empty" className="w-full bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-base text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400" />
        </label>
        <div className="flex flex-wrap gap-2"><Button className="min-h-11" disabled={busy} onClick={add}>Stand it on the shelf</Button>{picker}</div>
      </div>
    </div>
  );
}
