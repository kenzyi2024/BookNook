/**
 * Shared button primitive. One place for button roles + sizes so they stay
 * consistent. Visually matches the styles already used across the app.
 *
 *   variant: primary | secondary | soft | ghost | danger
 *   size:    sm | md | lg | icon
 */

const VARIANTS = {
  primary: 'bn-cloth [--c:var(--color-brand-500)] hover:[--c:var(--color-brand-600)] text-white',
  secondary: 'bg-surface text-ink shadow-[inset_0_0_0_1.5px_var(--color-stone-300)] hover:shadow-[inset_0_0_0_1.5px_currentColor]',
  soft: 'text-ink shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-brand-100',
  ghost: 'text-stone-600 hover:text-ink underline underline-offset-4 decoration-1',
  danger: 'text-status-dnf underline underline-offset-4 decoration-1',
};

const SIZES = {
  sm: 'px-3.5 min-h-11 text-sm',
  md: 'px-4 min-h-11 text-base',
  lg: 'px-5 min-h-12 text-base',
  icon: 'p-2',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  as: As = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-[4px] transition-[background-color,box-shadow,scale] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none';
  return <As className={`${base} ${SIZES[size]} ${VARIANTS[variant]} ${className}`} {...props} />;
}
