import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, BookOpen, Edit3, Sparkles, Share2, Headphones, RefreshCw, MoreHorizontal, Trash2, Feather, Users, Eye, MessageCircle } from 'lucide-react';
import StarRating from '../ui/StarRating';
import ReflectionsHistory from '../reflections/ReflectionsHistory';
import CharacterMap from './CharacterMap';
import MotifTracker from './MotifTracker';
import ContentWarningsModal from './ContentWarningsModal';
import SeriesPanel from './SeriesPanel';
import BookCover from '../ui/BookCover';
import Chip from '../ui/Chip';
import { level as cwLevel, LEVEL_ORDER } from '../../lib/contentWarnings';
import ConfirmDialog from '../ui/ConfirmDialog';
import AIToolsView from './AIToolsView';
import SessionLogger from './SessionLogger';
import NotesJournal from './NotesJournal';
import ShareCard from './ShareCard';
import ReadingDates from './ReadingDates';
import BookSummary from './BookSummary';
import { datesForStatus, filledMessage } from '../../lib/readingDates';
import { STATUS_OPTIONS } from '../../lib/status';
import { GENRE_OPTIONS, normalizeGenre } from '../../lib/genres';
import { MOODS } from '../../lib/moods';
import { resolveCover, refreshCover } from '../../lib/covers';
import { useToast } from '../ui/ToastProvider';

/**
 * Full-page view for one book: cover, metadata, status/rating controls, and the
 * Progress / Notes / AI tabs, plus a shareable finish card.
 */
export default function BookDetailView({ book, books = [], onUpdate, onBack, onDelete, onReflect, onOpenBook, onAsk }) {
  const [activeSubTab, setActiveSubTab] = useState('progress');
  const [ratingInput, setRatingInput] = useState(book.rating ? String(book.rating) : '');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasAttemptedFetch = useRef(false);
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cwOpen, setCwOpen] = useState(false);
  const [cwRevealed, setCwRevealed] = useState(false);
  const cwCount = (book.contentWarnings || []).length;
  const menuRef = useRef(null);
  useEffect(() => {
    const onDoc = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  // Refresh cover: fetch a fresh cover image, ignoring the cached/stored one.
  const refreshCoverNow = async () => {
    setRefreshing(true);
    try {
      const r = await refreshCover(book.title, book.author);
      if (r.coverUrl) {
        onUpdate({ coverUrl: r.coverUrl, spineColor: r.spineColor });
        toast.success('Cover updated.');
      } else {
        toast.error('No cover found for this title.');
      }
    } catch {
      toast.error("Couldn't refresh the cover.");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (book.coverUrl || hasAttemptedFetch.current) return;
    hasAttemptedFetch.current = true;
    resolveCover(book.title, book.author, '').then((r) => {
      if (r.coverUrl) onUpdate({ coverUrl: r.coverUrl, spineColor: r.spineColor });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.title, book.author, book.coverUrl]);

  const handleRatingChange = (val) => {
    setRatingInput(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0 && num <= 5) onUpdate({ rating: num });
  };

  const setRating = (num) => {
    setRatingInput(String(num));
    onUpdate({ rating: num });
  };

  const toggleMood = (mood) => {
    const cur = book.moods || [];
    const next = cur.includes(mood) ? cur.filter((m) => m !== mood) : [...cur, mood];
    onUpdate({ moods: next });
  };

  // Moving to Reading / Finished fills in an empty start / finish date with
  // today (never overwriting one the reader set), and says so.
  const handleStatusChange = (status) => {
    const { updates: dateUpdates, filled } = datesForStatus(book, status);
    const updates = { status, ...dateUpdates };
    if (status === 'read' && book.currentPage < book.totalPages) updates.currentPage = book.totalPages;
    onUpdate(updates);
    if (filled.length) toast.success(filledMessage(filled));
  };

  const tabs = [
    { id: 'progress', icon: <BookOpen size={18} />, label: 'Progress' },
    { id: 'notes', icon: <Edit3 size={18} />, label: 'Notes' },
    { id: 'characters', icon: <Users size={18} />, label: 'Characters' },
    { id: 'motifs', icon: <Eye size={18} />, label: 'Motifs' },
    { id: 'reflections', icon: <Feather size={18} />, label: 'Reflections' },
    { id: 'ai', icon: <Sparkles size={18} />, label: 'AI Tools' },
  ];

  return (
    <div className="max-w-4xl mx-auto mt-2 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-brand-600 transition-colors font-medium text-sm">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="More options"
            aria-expanded={menuOpen}
            className="p-2 rounded-full text-stone-400 hover:text-brand-600 hover:bg-stone-100 transition-colors"
          >
            <MoreHorizontal size={18} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-surface border border-stone-200 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
              <button
                onClick={() => { setMenuOpen(false); refreshCoverNow(); }}
                disabled={refreshing}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-50 transition-colors"
              >
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Refresh cover
              </button>
              <button
                onClick={() => { setMenuOpen(false); setConfirmOpen(true); }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-status-dnf hover:bg-red-50 transition-colors"
              >
                <Trash2 size={16} /> Delete book
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 mb-8 bg-surface p-6 rounded-3xl shadow-sm border border-stone-100">
        <BookCover
          book={book}
          className="w-48 h-72 shadow-2xl flex-shrink-0 mx-auto md:mx-0"
          titleClass="text-lg text-center px-3 pb-3"
          priority="high"
        />

        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <h1 className="text-3xl md:text-4xl font-display font-bold text-ink mb-2 leading-tight">{book.title}</h1>
          <p className="text-xl text-stone-600 font-display italic mb-4">{book.author}</p>

          <div className="flex flex-wrap items-center gap-3 mb-6">
            <select
              value={book.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              aria-label="Reading status"
              className="bg-stone-100 border border-stone-200 text-ink text-sm rounded-full px-4 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <span className="text-stone-500 text-sm font-medium px-3 py-1 bg-stone-50 rounded-full border border-stone-100 inline-flex items-center gap-1">
              {book.isAudio && <Headphones size={13} className="text-stone-400" />}{book.totalPages} pages
            </span>
            <select
              value={GENRE_OPTIONS.includes(book.genre) ? book.genre : (GENRE_OPTIONS.includes(normalizeGenre(book.genre)) ? normalizeGenre(book.genre) : 'Fiction')}
              onChange={(e) => onUpdate({ genre: e.target.value })}
              aria-label="Genre"
              title="Change genre"
              className="text-stone-600 text-sm font-medium pl-3 pr-2 py-1.5 bg-stone-50 rounded-full border border-stone-100 hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-400 cursor-pointer"
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <button
              onClick={() => onAsk(book)}
              className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full bg-brand-500 text-white hover:bg-brand-600 transition-colors"
            >
              <MessageCircle size={15} /> Talk about it
            </button>
            {book.status === 'read' && (
              <button
                onClick={() => setShareOpen(true)}
                className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
              >
                <Share2 size={15} /> Share
              </button>
            )}
          </div>

          {(book.status === 'read' || book.status === 'dnf') && (
            <div className="flex flex-wrap items-center gap-4 bg-stone-50 p-4 rounded-2xl border border-stone-100 max-w-full sm:w-max">
              <span className="text-sm font-semibold text-stone-500 uppercase tracking-wider">Your Rating:</span>
              <StarRating value={book.rating || 0} onChange={setRating} />
              <input
                type="number"
                step="0.01"
                min="0"
                max="5"
                aria-label="Rating out of 5"
                value={ratingInput}
                onChange={(e) => handleRatingChange(e.target.value)}
                className="w-20 bg-surface border border-stone-200 rounded-lg p-2 text-center font-bold text-stone-700 focus:outline-none focus:ring-2 focus:ring-brand-400"
                placeholder="0.00"
              />
            </div>
          )}

          <ReadingDates book={book} onUpdate={onUpdate} />

          <BookSummary book={book} onUpdate={onUpdate} />

          {/* Mood tags — how the book felt, not its genre */}
          <div className="mt-5">
            <span className="text-sm font-semibold text-stone-500 uppercase tracking-wider">Moods</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {MOODS.map((mood) => {
                const on = (book.moods || []).includes(mood);
                return (
                  <Chip key={mood} active={on} aria-pressed={on} onClick={() => toggleMood(mood)}>
                    {mood}
                  </Chip>
                );
              })}
            </div>
          </div>

          {/* Content warnings — hidden until revealed, since they can be spoilers */}
          <div className="mt-5">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-stone-500 uppercase tracking-wider">Content warnings</span>
              {cwCount > 0 && (
                <button onClick={() => setCwRevealed((r) => !r)} className="text-xs font-semibold text-brand-600 hover:text-brand-700">
                  {cwRevealed ? 'Hide' : `Show (${cwCount})`}
                </button>
              )}
              <button onClick={() => setCwOpen(true)} className="text-xs font-semibold text-stone-400 hover:text-brand-600 ml-auto">
                {cwCount > 0 ? 'Edit' : '+ Add'}
              </button>
            </div>
            {cwCount === 0 ? (
              <p className="text-sm text-stone-400 mt-1">None flagged — add your own or suggest with AI.</p>
            ) : cwRevealed ? (
              <div className="flex flex-wrap gap-2 mt-2">
                {[...(book.contentWarnings || [])]
                  .sort((a, b) => (LEVEL_ORDER[b.level] ?? 1) - (LEVEL_ORDER[a.level] ?? 1))
                  .map((w) => {
                    const l = cwLevel(w.level);
                    return (
                      <span key={w.name} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium" style={{ backgroundColor: l.bg, color: l.accent }}>
                        {w.name}
                        <span className="text-[10px] uppercase tracking-wide opacity-80">{l.label}</span>
                      </span>
                    );
                  })}
              </div>
            ) : (
              <p className="text-sm text-stone-400 mt-1 italic">Hidden — may contain spoilers.</p>
            )}
          </div>

          <SeriesPanel book={book} books={books} onUpdate={onUpdate} onOpenBook={onOpenBook} />
        </div>
      </div>

      <div className="flex border-b border-stone-200 mb-6 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`flex items-center gap-2 px-4 sm:px-6 py-4 text-sm font-semibold whitespace-nowrap shrink-0 transition-all border-b-2 ${
              activeSubTab === tab.id
                ? 'border-brand-500 text-brand-700'
                : 'border-transparent text-stone-400 hover:text-stone-600 hover:border-stone-300'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-surface p-6 md:p-8 rounded-3xl shadow-sm border border-stone-100 min-h-[400px]">
        {activeSubTab === 'progress' && <SessionLogger book={book} onUpdate={onUpdate} />}
        {activeSubTab === 'notes' && <NotesJournal book={book} onUpdate={onUpdate} />}
        {activeSubTab === 'characters' && <CharacterMap book={book} onUpdate={onUpdate} />}
        {activeSubTab === 'motifs' && <MotifTracker book={book} onUpdate={onUpdate} />}
        {activeSubTab === 'reflections' && <ReflectionsHistory book={book} onUpdate={onUpdate} onReflect={onReflect} />}
        {activeSubTab === 'ai' && <AIToolsView book={book} onUpdate={onUpdate} />}
      </div>

      {cwOpen && (
        <ContentWarningsModal
          book={book}
          current={book.contentWarnings || []}
          onSave={(list) => { onUpdate({ contentWarnings: list }); if (list.length) setCwRevealed(true); }}
          onClose={() => setCwOpen(false)}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        danger
        title="Delete this book?"
        message={`"${book.title}" will be permanently removed from your library.`}
        confirmLabel="Delete"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(book._id);
        }}
      />

      {shareOpen && <ShareCard kind="book" book={book} onClose={() => setShareOpen(false)} />}
    </div>
  );
}
