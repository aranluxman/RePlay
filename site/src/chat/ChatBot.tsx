import { useEffect, useRef, useState, type FormEvent } from 'react'
import { GREETING, STARTERS, type Entry } from './knowledge'
import { byId, reply } from './matcher'
import { LoopMark } from '../components/Icons'

type Msg =
  | { id: number; from: 'me'; text: string }
  | { id: number; from: 'bot'; text: string; link?: Entry['link']; chips?: Entry[] }

let nextId = 1
const chipsFor = (ids: string[] | undefined) => (ids ?? []).map(byId).filter(Boolean) as Entry[]

export function ChatBot() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>(() => [{ id: nextId++, from: 'bot', text: GREETING, chips: chipsFor(STARTERS) }])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing])

  useEffect(() => {
    if (!open) return
    field.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        launcher.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const respond = (question: string, forced?: Entry) => {
    setMsgs((m) => [...m, { id: nextId++, from: 'me', text: question }])
    setTyping(true)
    // a short, human-feeling pause; longer answers "take" a little longer to type
    const r = forced ? ({ kind: 'entry', entry: forced } as const) : reply(question)
    const len = r.kind === 'entry' ? r.entry.answer.length : 60
    setTimeout(() => {
      setTyping(false)
      setMsgs((m) => {
        const id = nextId++
        if (r.kind === 'entry') return [...m, { id, from: 'bot', text: r.entry.answer, link: r.entry.link, chips: chipsFor(r.entry.next) }]
        if (r.kind === 'text') return [...m, { id, from: 'bot', text: r.text }]
        return [...m, { id, from: 'bot', text: "I'm not sure about that one. Did you mean one of these?", chips: r.suggestions }]
      })
    }, 350 + Math.min(700, len * 3))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = input.trim()
    if (!q || typing) return
    setInput('')
    respond(q)
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="RePlay help chat"
          className="lg lg-strong chat-panel fixed bottom-24 bg-[linear-gradient(180deg,rgba(20,26,50,.93),rgba(10,13,28,.95))] right-3 z-[60] flex h-[min(36rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[28px] tab:right-6"
        >
          <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
            <img src="/app-icon-256.png" alt="" className="size-9 rounded-[10px]" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.95rem] font-semibold leading-tight">RePlay Help</p>
              <p className="flex items-center gap-1.5 text-[0.75rem] text-mist-500">
                <span className="size-1.5 rounded-full bg-go" /> Answers instantly, works offline
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="grid size-8 place-items-center rounded-full bg-white/[0.07] text-mist-200 transition-colors hover:bg-white/15"
            >
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>

          <div ref={log} className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {msgs.map((m) =>
              m.from === 'me' ? (
                <div key={m.id} className="bubble-in-me flex justify-end">
                  <p className="max-w-[85%] rounded-[20px] rounded-br-md px-4 py-2.5 text-[0.93rem] leading-snug text-white [background:var(--loop-gradient)]">
                    {m.text}
                  </p>
                </div>
              ) : (
                <div key={m.id} className="bubble-in space-y-2">
                  <p className="max-w-[90%] rounded-[20px] rounded-bl-md bg-white/[0.08] px-4 py-2.5 text-[0.93rem] leading-relaxed text-mist-50 ring-1 ring-white/[0.06]">
                    {m.text}
                  </p>
                  {m.link && (
                    <a
                      href={m.link.href}
                      onClick={() => m.link!.href.startsWith('#') && setOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-[0.82rem] font-semibold text-coral ring-1 ring-white/10 transition-colors hover:bg-white/[0.12]"
                    >
                      {m.link.label} →
                    </a>
                  )}
                  {m.chips && m.chips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {m.chips.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          disabled={typing}
                          onClick={() => respond(c.title, c)}
                          className="rounded-full px-3 py-1.5 text-[0.8rem] font-medium text-mist-200 ring-1 ring-white/15 transition-[background,transform] hover:bg-white/[0.08] active:scale-95 disabled:opacity-50"
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {typing && (
              <div className="bubble-in">
                <p className="typing inline-flex gap-1 rounded-[20px] rounded-bl-md bg-white/[0.08] px-4 py-3" aria-label="Typing">
                  <span className="size-1.5 rounded-full bg-mist-200" />
                  <span className="size-1.5 rounded-full bg-mist-200" />
                  <span className="size-1.5 rounded-full bg-mist-200" />
                </p>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="flex items-center gap-2 border-t border-white/[0.07] p-3">
            <label htmlFor="chat-input" className="sr-only">
              Ask a question
            </label>
            <input
              id="chat-input"
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about RePlay…"
              autoComplete="off"
              className="h-11 min-w-0 flex-1 rounded-full bg-white/[0.06] px-4 text-[0.95rem] text-mist-50 outline-none ring-1 ring-white/10 placeholder:text-mist-500 focus:ring-coral/60"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!input.trim() || typing}
              className="grid size-11 shrink-0 place-items-center rounded-full text-white transition-[transform,opacity] active:scale-90 disabled:opacity-40 [background:var(--loop-gradient)]"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
              </svg>
            </button>
          </form>
        </div>
      )}

      <button
        ref={launcher}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close help chat' : 'Open help chat'}
        className="lg lg-strong fixed bottom-5 right-3 z-[60] flex h-14 items-center gap-2.5 rounded-full pl-2 pr-5 text-[0.95rem] font-semibold transition-transform duration-300 ease-[var(--ease-spring)] hover:scale-105 active:scale-95 tab:right-6"
      >
        <span className="grid size-10 place-items-center rounded-full text-white [background:var(--loop-gradient)]">
          {open ? (
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          ) : (
            <LoopMark className="size-5" strokeWidth={2.2} />
          )}
        </span>
        <span>{open ? 'Close' : 'Ask RePlay'}</span>
      </button>
    </>
  )
}
