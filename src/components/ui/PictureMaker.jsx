import { useEffect, useRef, useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
import Button from './Button';
import { useToast } from './ToastProvider';
import { useTheme } from '../../context/ThemeContext';
import { drawShareCard, SHAPES, WIDTH } from '../../lib/shareCard';
import { THEMES, DEFAULT_THEME } from '../../lib/themes';

const canShare = () => {
  try {
    return navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }) === true;
  } catch {
    return false;
  }
};

/**
 * A picture to send or save, with its shape, light and color to choose.
 * `card` is what lib/shareCard draws, or null while its images load. `children`
 * are further choices for this kind of picture.
 */
export default function PictureMaker({ card, name, label, children }) {
  const toast = useToast();
  const { theme: current, dark } = useTheme();
  const canvas = useRef(null);
  const [theme, setTheme] = useState(THEMES[current] ? current : DEFAULT_THEME);
  const [night, setNight] = useState(dark);
  const [shape, setShape] = useState('post');
  const [cut, setCut] = useState(false);
  const [phone] = useState(canShare);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !card) return;
    const result = drawShareCard(ctx, card, { theme, night, shape });
    setCut(result.cut); // known only after measuring on the canvas
  }, [card, theme, night, shape]);

  const picture = () => new Promise((resolve, reject) => {
    canvas.current.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no picture'))), 'image/png');
  });
  const save = async () => {
    try {
      const url = URL.createObjectURL(await picture());
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      toast.error('Couldn’t save the picture.');
    }
  };
  const share = async () => {
    try {
      await navigator.share({ files: [new File([await picture()], name, { type: 'image/png' })] });
    } catch (err) {
      if (err.name !== 'AbortError') toast.error('Couldn’t share the picture. You can save it instead.');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture() })]);
      toast.success('Picture copied.');
    } catch {
      toast.error('Couldn’t copy the picture. You can save it instead.');
    }
  };

  return (
    <div className="grid gap-x-10 gap-y-6 sm:grid-cols-[minmax(0,1fr)_17.5rem] items-start">
      <div className="flex justify-center">
        <canvas
          ref={canvas}
          width={WIDTH}
          height={SHAPES[shape]}
          role="img"
          aria-label={label}
          className={`max-w-full max-h-[46dvh] sm:max-h-[64dvh] rounded-lg shadow-lg transition-opacity ${card ? '' : 'opacity-0'}`}
          style={{ aspectRatio: `${WIDTH} / ${SHAPES[shape]}` }}
        />
      </div>

      <div className="space-y-5">
        <div className="flex flex-wrap gap-x-3 gap-y-5 sm:flex-col">
          <Choice label="Shape" options={[['post', 'Post'], ['story', 'Story']]} value={shape} onChange={setShape} />
          <Choice label="Light" options={[[false, 'Daytime'], [true, 'Lamplight']]} value={night} onChange={setNight} />
        </div>
        <fieldset>
          <legend className="text-sm font-semibold text-ink mb-1">Color</legend>
          <div className="flex flex-wrap -ml-1.5">
            {Object.entries(THEMES).map(([id, t]) => (
              <label key={id} className="w-11 h-11 grid place-items-center cursor-pointer" title={t.label}>
                <input type="radio" name="share-color" className="peer sr-only" checked={theme === id} onChange={() => setTheme(id)} aria-label={t.label} />
                <span className="w-7 h-7 rounded-full peer-checked:ring-2 ring-offset-2 ring-offset-paper ring-ink peer-focus-visible:outline-2 outline-brand-500 outline-offset-4" style={{ backgroundColor: t.swatch }} />
              </label>
            ))}
          </div>
        </fieldset>
        {children}
        {cut && <p role="status" className="text-sm text-ink">The end doesn’t fit on this page.{shape === 'post' ? ' A story has more room.' : ''}</p>}
        <div className="flex sm:flex-col gap-2">
          {phone && <Button size="lg" className="flex-1" disabled={!card} onClick={share}><Share2 size={18} /> Share</Button>}
          <Button size="lg" variant={phone ? 'soft' : 'primary'} className="flex-1" disabled={!card} onClick={save}><Download size={18} /> Save</Button>
          {!phone && typeof ClipboardItem !== 'undefined' && <Button size="lg" variant="soft" className="flex-1" disabled={!card} onClick={copy}><Copy size={18} /> Copy</Button>}
        </div>
      </div>
    </div>
  );
}

function Choice({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink mb-1.5">{label}</legend>
      <div className="inline-flex rounded-full border border-stone-300 bg-surface p-0.5">
        {options.map(([id, text]) => (
          <label key={text} className="cursor-pointer">
            <input type="radio" name={`share-${label}`} className="peer sr-only" checked={value === id} onChange={() => onChange(id)} />
            <span className="flex items-center min-h-10 px-3 sm:px-4 rounded-full text-sm font-semibold text-stone-600 peer-checked:bg-brand-500 peer-checked:text-white peer-focus-visible:outline-2 outline-brand-500 outline-offset-2">{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
