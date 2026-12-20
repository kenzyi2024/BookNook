import { CAT_B, CAT_IN_WINDOW, WORDMARK } from '../../lib/logoPaths';

/**
 * The Booknook logo in the current text color. `short` is the cat's b by itself.
 * When the lamp is lit (`lit`), the cat's window glows.
 */
export default function Logo({ short = false, lit = false, className = '' }) {
  const { box, path } = short ? CAT_B : WORDMARK;
  const glow = `transition-opacity duration-700 ${lit ? 'opacity-100' : 'opacity-0'}`;
  return (
    <svg viewBox={box} role="img" aria-label="BookNook" className={`block w-auto ${className}`}>
      <ellipse cx="144" cy="156" rx="59" ry="58" fill="#f0c667" className={glow} />
      <path d={path} fill="currentColor" fillRule="evenodd" />
      <path d={CAT_IN_WINDOW} fill="#2b2a18" className={glow} />
    </svg>
  );
}
