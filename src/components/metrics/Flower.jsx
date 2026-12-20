import { useState } from 'react';
import { plateUrl } from '../../lib/flowers';
import './garden.css';

const failed = new Set(); // plates that couldn't be loaded, so they aren't tried again

/** A flower cut out of its plate. Offline, a drawn one takes its place. */
export default function Flower({ plate, className = '', style }) {
  const [missing, setMissing] = useState(failed.has(plate));
  if (missing) {
    return (
      <svg viewBox="0 0 69 100" className={`gd-flower ${className}`} style={style} aria-hidden="true">
        <path d="M35 92C33 70 36 52 35 34M35 72C24 70 18 62 17 54c9 1 16 7 18 18zM35 62c10-3 15-10 16-18-9 1-15 8-16 18z" fill="#6f7f4d" stroke="#4d6040" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M35 36C22 36 18 24 22 10c5 2 8 5 10 9 1-6 2-9 3-13 2 4 3 7 4 13 2-4 5-7 10-9 4 14-1 26-14 26z" fill="#8d3c4b" />
        <path d="M35 36c-5-6-5-16 0-26 5 10 5 20 0 26z" fill="#b56a6f" />
      </svg>
    );
  }
  return (
    <img
      src={plateUrl(plate)}
      alt=""
      decoding="async"
      draggable={false}
      onError={() => { failed.add(plate); setMissing(true); }}
      className={`gd-flower gd-cut ${className}`}
      style={style}
    />
  );
}
