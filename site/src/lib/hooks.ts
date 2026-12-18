import { useEffect, useRef, useState, type RefObject } from 'react'

/** Adds .is-in to every .reveal element the first time it scrolls into view. */
export function useRevealAll() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

export function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
/** True on devices with a precise pointer that can hover (mice, trackpads). */
export const useFinePointer = () => useMedia('(hover: hover) and (pointer: fine)')

/**
 * One global listener that writes the pointer position into --mx/--my on whichever
 * .lg surface is under it, so every glass pane gets a specular sheen for free.
 * Also drives the page-wide spotlight (--sx/--sy on <html>).
 */
export function useGlassSheen() {
  useEffect(() => {
    let raf = 0
    let ev: PointerEvent | null = null
    const flush = () => {
      raf = 0
      if (!ev) return
      const root = document.documentElement
      root.style.setProperty('--sx', `${ev.clientX}px`)
      root.style.setProperty('--sy', `${ev.clientY}px`)
      const el = (ev.target as Element | null)?.closest?.('.lg') as HTMLElement | null
      if (el) {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${ev.clientX - r.left}px`)
        el.style.setProperty('--my', `${ev.clientY - r.top}px`)
      }
    }
    const on = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      ev = e
      if (!raf) raf = requestAnimationFrame(flush)
    }
    window.addEventListener('pointermove', on, { passive: true })
    return () => {
      window.removeEventListener('pointermove', on)
      cancelAnimationFrame(raf)
    }
  }, [])
}

/**
 * Spring stepped with semi-implicit Euler. damping 1 = critically damped (Apple's default).
 * `response` is the time constant in seconds, not a duration.
 */
export function stepSpring(s: { x: number; v: number }, target: number, dt: number, response = 0.35, damping = 1) {
  const k = (2 * Math.PI / response) ** 2
  const c = (4 * Math.PI * damping) / response
  s.v += (-k * (s.x - target) - c * s.v) * dt
  s.x += s.v * dt
}

/** Magnetic pull toward the pointer for buttons. Writes --tx/--ty. */
export function useMagnetic<T extends HTMLElement>(strength = 0.28): RefObject<T | null> {
  const ref = useRef<T>(null)
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || !fine || reduced) return
    const x = { x: 0, v: 0 }
    const y = { x: 0, v: 0 }
    const target = { x: 0, y: 0 }
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016)
      last = now
      stepSpring(x, target.x, dt, 0.4)
      stepSpring(y, target.y, dt, 0.4)
      el.style.setProperty('--tx', `${x.x.toFixed(2)}px`)
      el.style.setProperty('--ty', `${y.x.toFixed(2)}px`)
      const settled =
        Math.abs(x.x - target.x) < 0.05 && Math.abs(y.x - target.y) < 0.05 && Math.abs(x.v) + Math.abs(y.v) < 0.05
      raf = settled ? 0 : requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      target.x = (e.clientX - (r.left + r.width / 2)) * strength
      target.y = (e.clientY - (r.top + r.height / 2)) * strength
      kick()
    }
    const leave = () => {
      target.x = 0
      target.y = 0
      kick()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(raf)
    }
  }, [fine, reduced, strength])
  return ref
}

/** Card tilt toward the pointer. Writes --rx/--ry on a .tilt element. */
export function useTilt<T extends HTMLElement>(max = 6): RefObject<T | null> {
  const ref = useRef<T>(null)
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || !fine || reduced || max === 0) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      el.dataset.active = 'true'
      el.style.setProperty('--rx', `${(-py * max).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(px * max).toFixed(2)}deg`)
    }
    const leave = () => {
      el.dataset.active = 'false'
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [fine, reduced, max])
  return ref
}

/**
 * 0 → 1 progress of a tall element scrolling through the viewport
 * (0 when its top hits the top of the screen, 1 when its bottom hits the bottom).
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>) {
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const on = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const span = r.height - window.innerHeight
      setP(span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0)
    }
    const req = () => {
      if (!raf) raf = requestAnimationFrame(on)
    }
    on()
    window.addEventListener('scroll', req, { passive: true })
    window.addEventListener('resize', req)
    return () => {
      window.removeEventListener('scroll', req)
      window.removeEventListener('resize', req)
      cancelAnimationFrame(raf)
    }
  }, [ref])
  return p
}
