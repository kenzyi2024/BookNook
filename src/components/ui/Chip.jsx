/**
 * Shared pill/chip primitive for filters, moods, and tags. `active` fills it with
 * cloth; otherwise it's an outline.
 */
export default function Chip({ active = false, className = '', ...props }) {
  return (
    <button
      className={`px-3.5 min-h-11 rounded-[4px] text-sm transition-colors ${
        active
          ? 'bn-cloth text-cream'
          : 'text-ink shadow-[inset_0_0_0_1.5px_var(--color-stone-300)] hover:shadow-[inset_0_0_0_1.5px_currentColor]'
      } ${className}`}
      {...props}
    />
  );
}
