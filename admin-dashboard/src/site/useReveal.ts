import { useEffect } from 'react'

const SELECTOR = '.reveal:not(.reveal-in), .reveal-left:not(.reveal-in), .reveal-right:not(.reveal-in), .reveal-scale:not(.reveal-in)'

/** Adds .reveal-in to every scroll-reveal element when it enters the viewport. Re-runs on page change. */
export function useReveal(key: string) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR))
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('reveal-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('reveal-in')
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -48px 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [key])
}
