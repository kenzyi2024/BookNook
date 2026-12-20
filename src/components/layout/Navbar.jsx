import { Armchair, Lamp, Library, MessageCircle, NotebookPen, Plus, Sprout, User } from 'lucide-react';
import Logo from '../brand/Logo';
import SoundPlayer from '../sound/SoundPlayer';
import { useTheme } from '../../context/ThemeContext';
import { useSound } from '../../lib/sound';

const TABS = [
  { id: 'home', label: 'Nook', icon: Armchair },
  { id: 'library', label: 'Shelf', icon: Library },
  { id: 'companion', label: 'Companion', icon: MessageCircle },
  { id: 'quotes', label: 'Journal', icon: NotebookPen },
  { id: 'metrics', label: 'Stats', icon: Sprout },
];
const round = 'w-11 h-11 shrink-0 rounded-full grid place-items-center border-[1.5px] border-current overflow-hidden transition-colors';

/**
 * The cloth bar: logo, sounds, the lamp, add a book and settings. The five tabs
 * are paper markers in the bar on wide screens and along the bottom, within
 * thumb reach, on phones.
 */
export default function Navbar({ activeTab, onTab, onAdd, onSettings, user }) {
  const { dark, toggleDark } = useTheme();
  const { current } = useSound();
  return (
    <>
      <header className="bn-cloth text-cream sticky top-0 z-[60] pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-(--bar) flex items-center gap-2 sm:gap-2.5">
          <button onClick={() => onTab('home')} className="mr-auto shrink-0 min-h-11 flex items-center" aria-label="Go to your nook">
            {/* With a sound playing there's one more button, so a phone gets the short logo. */}
            <Logo lit={dark} className={`h-[26px] xl:h-9 ${current ? 'hidden sm:block' : ''}`} />
            {current && <Logo short lit={dark} className="h-9 sm:hidden" />}
          </button>

          <nav aria-label="Main" className="hidden md:flex self-stretch items-end gap-0.5">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`flex items-center gap-2 px-1.5 min-[820px]:px-2.5 lg:px-4 h-12 rounded-t-[5px] ${activeTab === id ? 'bg-paper text-ink' : 'hover:bg-black/15'}`}
              >
                <Icon size={19} className="hidden xl:block" /> {label}
              </button>
            ))}
          </nav>

          <div className={current ? '' : 'hidden md:block'}><SoundPlayer className={round} /></div>
          <button onClick={toggleDark} aria-pressed={dark} aria-label="Lamplight" title={dark ? 'Turn the lamp off' : 'Light the lamp'} className={`${round} ${dark ? 'bg-[#e6c777] text-[#2b2620] !border-[#e6c777]' : ''}`}>
            <Lamp size={21} strokeWidth={1.75} />
          </button>
          <button onClick={onAdd} aria-label="Add a book" title="Add a book" className={round}><Plus size={22} strokeWidth={1.75} /></button>
          <button onClick={onSettings} className={round} aria-label="Settings" title="Settings">
            {user?.profilePicture ? <img src={user.profilePicture} alt="" className="w-full h-full object-cover" /> : <User size={21} strokeWidth={1.75} />}
          </button>
        </div>
      </header>

      <nav aria-label="Main" className="md:hidden bn-cloth text-cream fixed bottom-0 inset-x-0 z-[60] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const on = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => onTab(id)}
                aria-current={on ? 'page' : undefined}
                className={`min-w-0 min-h-[3.75rem] flex flex-col items-center justify-center gap-1 text-[15px] leading-none ${on ? 'bg-paper text-ink' : ''}`}
              >
                <Icon size={21} strokeWidth={1.75} className={`transition-transform duration-300 ${on ? '-translate-y-0.5' : ''}`} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
