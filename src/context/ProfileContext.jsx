import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { library, adoptOldGuestLibrary } from '../lib/library';
import { DEFAULT_THEME } from '../lib/themes';

const ProfileContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useProfile = () => {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
};

const BLANK = { name: '', theme: DEFAULT_THEME, shelfDecor: [], profilePicture: '', started: false };

/**
 * The reader's name, photo, theme and shelf decorations. There are no accounts:
 * like the books, the profile lives only on this device.
 */
export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(BLANK);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'blocked'

  const reload = useCallback(async () => {
    try {
      setProfile({ ...BLANK, ...(await library.profile()) });
      setStatus('ready');
    } catch (err) {
      console.error('Could not open on-device storage:', err);
      setStatus('blocked');
    }
  }, []);

  useEffect(() => {
    adoptOldGuestLibrary()
      .catch((err) => console.error('Could not move the old guest library:', err))
      .then(reload);
  }, [reload]);

  const updateProfile = useCallback(async (changes) => {
    const next = { ...BLANK, ...(await library.saveProfile(changes)) };
    setProfile(next);
    return next;
  }, []);

  const value = useMemo(() => ({ profile, status, updateProfile, reload }), [profile, status, updateProfile, reload]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
