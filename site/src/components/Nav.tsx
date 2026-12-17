import { useEffect, useState } from 'react'
import { downloadIcon } from '@raydenui/ui/icons'
import { Button } from '@raydenui/ui'
import { DOWNLOAD_URL } from '../config'

const links = [
  { href: '#demo', label: 'See it work' },
  { href: '#features', label: 'Features' },
  { href: '#uses', label: 'Use cases' },
  { href: '#install', label: 'Install' },
  { href: '#faq', label: 'FAQ' },
]

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 tab:px-5">
      <nav
        aria-label="Main"
        className={`rayden-dark mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-2xl pl-3 pr-2 transition-[background,border-color,box-shadow] duration-300 ${
          scrolled ? 'glass' : 'border border-transparent'
        }`}
      >
        <a href="#top" className="flex items-center gap-2.5 rounded-lg pr-2" aria-label="RePlay home">
          <img src="/app-icon-256.png" alt="" width={30} height={30} className="size-[30px] rounded-[8px]" />
          <span className="text-[1.05rem] font-semibold tracking-tight text-mist-50">RePlay</span>
        </a>
        <ul className="hidden items-center gap-1 mid:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="rounded-lg px-3 py-2 text-[0.9rem] font-medium text-mist-400 transition-colors hover:text-mist-50"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <Button as="a" href={DOWNLOAD_URL} variant="primary" size="sm" icon={downloadIcon} iconPosition="leading">
          Download
        </Button>
      </nav>
    </header>
  )
}
