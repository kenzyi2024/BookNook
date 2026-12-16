import { Plus, Library, BarChart2, Armchair, MessageCircle, NotebookPen, User } from 'lucide-react';
import logoImg from '../../assets/logo.png';
import AmbientPlayer from '../ambient/AmbientPlayer';

/**
 * Top navigation: logo, add-book and settings, with the view switcher in
 * the bar on wide screens and along the bottom, within thumb reach, on phones.
 */
export default function Navbar({ activeTab, onTab, onAdd, onSettings, user }) {
  const tabs = [
    { id: 'home', label: 'Nook', icon: <Armchair size={18} /> },
    { id: 'library', label: 'Shelf', icon: <Library size={18} /> },
    { id: 'companion', label: 'Companion', icon: <MessageCircle size={18} /> },
    { id: 'quotes', label: 'Journal', icon: <NotebookPen size={18} /> },
    { id: 'metrics', label: 'Stats', icon: <BarChart2 size={18} /> },
  ];

  return (
    <>
    <nav className="bg-paper/85 backdrop-blur-md border-b border-brand-900/10 sticky top-0 z-[60] pt-[env(safe-area-inset-top)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-4">
        <button
          onClick={() => onTab('home')}
          className="flex items-center shrink-0 transition-transform hover:scale-[1.03] origin-left"
          aria-label="Go to your nook"
        >
          <img src={logoImg} alt="BookNook" className="h-14 md:h-18 w-auto object-contain" />
        </button>

        <div className="hidden md:flex items-center gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onTab(t.id)}
                aria-label={t.label}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2 px-3 lg:px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  active ? 'bg-brand-100 text-brand-800' : 'text-stone-600 hover:text-brand-700'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <AmbientPlayer />
          <button
            onClick={onAdd}
            aria-label="Add a book"
            className="bg-brand-500 hover:bg-brand-600 text-white p-2.5 md:px-5 md:py-2.5 rounded-full flex items-center gap-2 transition-all shadow-md hover:shadow-lg font-semibold"
          >
            <Plus size={18} strokeWidth={2.5} />
            <span className="hidden md:inline text-sm">Add Book</span>
          </button>

          <button
            onClick={onSettings}
            className="w-11 h-11 rounded-full bg-brand-500 text-white grid place-items-center hover:bg-brand-600 transition-colors overflow-hidden"
            aria-label="Settings"
          >
            {user?.profilePicture ? <img src={user.profilePicture} alt="" className="w-full h-full object-cover" /> : <User size={20} strokeWidth={2.25} />}
          </button>
        </div>
      </div>
    </nav>
    <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-[60] bg-surface/95 backdrop-blur-md border-t border-stone-200 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onTab(t.id)}
            aria-current={activeTab === t.id ? 'page' : undefined}
            className={`min-h-14 flex flex-col items-center justify-center gap-1 text-xs font-semibold ${activeTab === t.id ? 'text-brand-700' : 'text-stone-600'}`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
    </nav>
    </>
  );
}
