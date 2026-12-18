import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DOWNLOAD_URL } from '../config'
import { Btn } from './ui'
import { Download } from './Icons'

const links = [
  { id: 'story', label: 'How it works' },
  { id: 'try', label: 'Try it' },
  { id: 'features', label: 'Features' },
  { id: 'install', label: 'Install' },
  { id: 'faq', label: 'FAQ' },
]

/** Which section is under the middle of the screen right now. */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    const els = links.map((l) => document.getElementById(l.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    const onTop = () => window.scrollY < 200 && setActive(null)
    window.addEventListener('scroll', onTop, { passive: true })
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onTop)
    }
  }, [])
  return active
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const active = useActiveSection()
  const list = useRef<HTMLUListElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useLayoutEffect(() => {
    // measure the <li> (its offsetParent is the <ul>); the <a>'s offsetParent is its own relative <li>
    const li = active ? list.current?.querySelector<HTMLAnchorElement>(`a[href="#${active}"]`)?.parentElement : null
    setPill(li ? { left: li.offsetLeft, width: li.offsetWidth } : null)
  }, [active])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 tab:px-5">
      <nav
        aria-label="Main"
        className={`mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 rounded-full pl-2 pr-2 transition-[background,box-shadow,backdrop-filter] duration-500 ${
          scrolled ? 'lg lg-strong' : ''
        }`}
      >
        <a href="#top" className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3" aria-label="RePlay home">
          <img src="/app-icon-256.png" alt="" width={32} height={32} className="size-8 rounded-[9px] shadow-lg" />
          <span className="text-[1.05rem] font-semibold tracking-tight text-mist-50">RePlay</span>
        </a>
        <ul ref={list} className="relative hidden items-center mid:flex">
          <span
            aria-hidden
            className="absolute top-1/2 h-9 -translate-y-1/2 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,.12)] transition-[left,width,opacity] duration-500 ease-[var(--ease-spring)]"
            style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
          />
          {links.map((l) => (
            <li key={l.id} className="relative">
              <a
                href={`#${l.id}`}
                aria-current={active === l.id ? 'true' : undefined}
                className={`block rounded-full px-3.5 py-2 text-[0.9rem] font-medium transition-colors ${
                  active === l.id ? 'text-mist-50' : 'text-mist-400 hover:text-mist-50'
                }`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <Btn href={DOWNLOAD_URL} size="sm" icon={<Download className="size-4" strokeWidth={2.2} />}>
          Download
        </Btn>
      </nav>
    </header>
  )
}
