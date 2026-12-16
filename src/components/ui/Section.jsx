/** A titled part of a page, set off by a hairline. The first one has no line. */
export default function Section({ title, lead, action, children, className = '' }) {
  return (
    <section className={`min-w-0 border-t border-stone-300/70 pt-7 first:border-t-0 first:pt-0 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4">
        <h2 className="font-display font-semibold text-2xl text-ink">{title}</h2>
        {action}
      </div>
      {lead && <p className="text-stone-600 -mt-2 mb-4 max-w-prose">{lead}</p>}
      {children}
    </section>
  );
}
