// Shared UI pieces, in the style of grailnotebook.com: monospace, 1px and dashed lines, gold `## headings`,
// text buttons and [x] checkboxes.

import { useEffect, type ReactNode } from 'react'
import { Icon } from './icons'

export function TopBar({
  title,
  onBack,
  children,
  sub,
}: {
  title?: ReactNode
  sub?: ReactNode
  onBack?: () => void
  children?: ReactNode
}) {
  return (
    <header
      className="sticky top-0 z-10 -mx-4 mb-4 flex items-center gap-1 border-b border-ink-surface2 bg-ink px-2 pb-2 md:-mx-8 md:px-6"
      style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)' }}
    >
      {onBack && (
        <button onClick={onBack} aria-label="Back" className="icon-btn">
          <Icon.back size={18} />
        </button>
      )}
      <div className={`min-w-0 flex-1 ${onBack ? '' : 'pl-2'}`}>
        {typeof title === 'string' ? (
          <h1 className="truncate text-[15px] font-bold text-paper">{title}</h1>
        ) : (
          title
        )}
        {sub && <p className="truncate text-xs text-paper-dimmer">{sub}</p>}
      </div>
      <div className="flex items-center gap-1">{children}</div>
    </header>
  )
}

/** A text button in brackets: [preview] */
export function TextButton({
  children,
  onClick,
  title,
  danger,
  disabled,
}: {
  children: ReactNode
  onClick: () => void
  title?: string
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`px-1 py-1 text-sm transition-colors disabled:opacity-35 ${danger ? 'text-paper-dim hover:text-warn' : 'text-paper-dim hover:text-paper'}`}
    >
      [{children}]
    </button>
  )
}

export function Sheet({
  open,
  onClose,
  children,
  label,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  label?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 animate-fade md:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={label}
        className="w-full max-w-lg border border-ink-surface2 bg-ink-surface p-3 animate-slide-up md:animate-fade-in"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + 1rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

export function SheetItem({
  label,
  hint,
  onClick,
  danger,
  disabled,
}: {
  label: string
  hint?: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full flex-col px-3 py-2 text-left transition-colors hover:bg-ink-surface2 disabled:opacity-35
        ${danger ? 'text-warn' : 'text-paper'}`}
    >
      <span className="text-sm">
        <span className={danger ? '' : 'text-accent'}>&gt; </span>
        {label}
      </span>
      {hint && <span className="pl-[2ch] text-xs text-paper-dimmer">{hint}</span>}
    </button>
  )
}

/** An on/off option: [x] label */
export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean
  onChange: (on: boolean) => void
  label: string
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`shrink-0 text-sm ${on ? 'text-accent' : 'text-paper-dimmer'} hover:text-paper`}
    >
      {on ? '[x]' : '[ ]'}
    </button>
  )
}

export function Section({
  title,
  children,
  footer,
}: {
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <section className="mb-7">
      <h2 className="eyebrow mb-1">{title}</h2>
      <div className="divide-y divide-dashed divide-ink-surface2">{children}</div>
      {footer && <p className="mt-2 text-xs leading-relaxed text-paper-dimmer">{footer}</p>}
    </section>
  )
}

export function Row({
  title,
  hint,
  children,
  onClick,
}: {
  title: ReactNode
  hint?: ReactNode
  children?: ReactNode
  onClick?: () => void
}) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-paper">{title}</span>
        {hint && (
          <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-paper-dimmer">{hint}</span>
        )}
      </span>
      {children}
    </>
  )
  const className = 'flex w-full items-center gap-4 py-2.5 text-left'
  return onClick ? (
    <button onClick={onClick} className={`${className} transition-colors hover:bg-ink-surface`}>
      {inner}
      <span className="text-paper-dimmer">&gt;</span>
    </button>
  ) : (
    <div className={className}>{inner}</div>
  )
}

export function SearchField({
  value,
  onChange,
  placeholder = 'search notes',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <label className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-accent">
        /
      </span>
      <input
        type="search"
        data-search
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="tap w-full border border-ink-surface2 bg-ink py-2 pl-8 pr-9 text-sm text-paper outline-none
          placeholder:text-paper-dimmer transition-colors focus:border-accent [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          aria-label="Clear"
          className="absolute right-1 top-1/2 -translate-y-1/2 icon-btn h-8 min-h-0 w-8 min-w-0"
        >
          <Icon.close size={14} />
        </button>
      )}
    </label>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="py-16 animate-fade-in">
      <p className="text-sm text-paper-dim">
        <span className="text-paper-dimmer"># </span>
        {title}
      </p>
      {children && (
        <div className="mt-1 max-w-md pl-[2ch] text-xs leading-relaxed text-paper-dimmer">{children}</div>
      )}
    </div>
  )
}
