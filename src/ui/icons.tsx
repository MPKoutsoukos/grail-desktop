// Icon modules export components and a shared stroke constant together, by design.
/* eslint-disable react-refresh/only-export-components */
// The few icons the app still uses (Lucide, one stroke weight) and grail's wordmark. Everything else is
// text, like the website.

import type { LucideProps } from 'lucide-react'
import { ArrowLeft, X } from 'lucide-react'

export const STROKE = 1.75

const wrap = (LucideIcon: React.ComponentType<LucideProps>) => (props: LucideProps) => (
  <LucideIcon strokeWidth={STROKE} size={20} {...props} />
)

export const Icon = {
  back: wrap(ArrowLeft),
  close: wrap(X),
}

/** grail's wordmark: the word in Newsreader, gold, as on the app icon and the website. */
export function Wordmark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`font-wordmark leading-none tracking-[-0.01em] ${className}`} style={{ fontSize: size }}>
      grail
    </span>
  )
}
