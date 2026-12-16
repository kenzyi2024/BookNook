/** The title at the top of every tab, with an optional line under it and an action. */
export default function PageHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-4 gap-y-3 mb-6 ${className}`}>
      <div className="min-w-0">
        <h1 className="font-display font-semibold text-3xl sm:text-4xl leading-tight text-ink tracking-tight">{title}</h1>
        {subtitle ? <p className="text-stone-600 mt-1">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0 flex items-center gap-2">{action}</div> : null}
    </div>
  );
}
