import { useEffect, useState } from 'react'

/**
 * Counts from 0 up to `count`, one step every `interval` ms, starting after `delay` ms.
 * With `loop` it starts again from 0. The tour illustrations use it to play out step by step.
 */
export function useReveal(count: number, interval: number, delay = 250, loop = false) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    let current = 0
    let ticker: ReturnType<typeof setInterval> | undefined
    const start = setTimeout(() => {
      ticker = setInterval(() => {
        current = loop && current >= count ? 0 : current + 1
        setShown(current)
        if (!loop && current >= count && ticker) clearInterval(ticker)
      }, interval)
    }, delay)
    return () => {
      clearTimeout(start)
      if (ticker) clearInterval(ticker)
    }
  }, [count, interval, delay, loop])
  return shown
}

/** Tailwind classes that fade and slide an element in once `visible` is true. */
export const fadeIn = (visible: boolean) =>
  `transition-all duration-500 ${visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`
