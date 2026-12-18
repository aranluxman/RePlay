import { useCallback, useEffect, useRef, useState } from 'react'
import { SectionHead, Segmented} from './ui'
import { d } from '../lib/style'
import { Cursor } from './Icons'

/*
  A tiny RePlay in the browser. The stage records pointer moves and clicks as
  [time ms, x %, y %, kind] events, then replays them with a ghost cursor.
  Keys mirror the app: F8 record, F9 play, F10 / Esc×3 stop. On a MacBook the
  F-keys need fn, so R / P / S work too (unless you're typing in a field).
*/

type Kind = 'move' | 'down'
type Ev = { t: number; x: number; y: number; k: Kind }
type Phase = 'idle' | 'rec' | 'play'
type LoopOpt = '1' | '3' | 'inf'
type SpeedOpt = '1' | '2' | '4'

const TILES = [
  { id: 'a', x: 14, y: 30, label: 'Export' },
  { id: 'b', x: 38, y: 62, label: 'Save' },
  { id: 'c', x: 62, y: 28, label: 'Next' },
  { id: 'd', x: 84, y: 64, label: 'Done' },
]
const TILE_R = 9 // hit radius in % of stage width

function hitTile(x: number, y: number, aspect: number) {
  return TILES.find((t) => Math.hypot(t.x - x, (t.y - y) / aspect) < TILE_R)?.id
}

export function Playground() {
  const stage = useRef<HTMLDivElement>(null)
  const [phase, setPhaseState] = useState<Phase>('idle')
  const [recCount, setRecCount] = useState(0)
  const [events, setEvents] = useState<Ev[]>([])
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null)
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; me: boolean }[]>([])
  const [lit, setLit] = useState<Record<string, number>>({})
  const [loops, setLoops] = useState<LoopOpt>('3')
  const [speed, setSpeed] = useState<SpeedOpt>('2')
  const [run, setRun] = useState(0)
  const [replayed, setReplayed] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [hint, setHint] = useState('Press Record (or F8), move around and click the tiles, then press Record again.')

  const rec = useRef<{ start: number; evs: Ev[] }>({ start: 0, evs: [] })
  const raf = useRef(0)
  const escTimes = useRef<number[]>([])
  // callbacks read the phase synchronously, so keep a ref in step with the state
  const phaseRef = useRef<Phase>('idle')
  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p
    setPhaseState(p)
  }, [])

  const ripple = useCallback((x: number, y: number, me: boolean) => {
    const id = performance.now() + Math.random()
    setRipples((r) => [...r, { id, x, y, me }])
    setTimeout(() => setRipples((r) => r.filter((q) => q.id !== id)), 700)
    const el = stage.current
    const aspect = el ? el.clientHeight / el.clientWidth : 0.56
    const tile = hitTile(x, y, aspect)
    if (tile) setLit((l) => ({ ...l, [tile]: (l[tile] ?? 0) + 1 }))
  }, [])

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current)
    if (phaseRef.current === 'rec') {
      const evs = rec.current.evs
      setEvents(evs)
      setHint(evs.length ? `Recorded ${evs.length} actions. Press Play (or F9) and keep your hands off.` : 'Nothing recorded. Try moving inside the box.')
    } else if (phaseRef.current === 'play') {
      setHint('Stopped. Press Play to go again, or Record to start over.')
    }
    setGhost(null)
    setPhase('idle')
  }, [setPhase])

  const record = useCallback(() => {
    if (phaseRef.current === 'rec') return stop()
    cancelAnimationFrame(raf.current)
    rec.current = { start: performance.now(), evs: [] }
    setLit({})
    setReplayed(0)
    setGhost(null)
    setPhase('rec')
    setHint('Recording… move and click inside the box. Press Record (F8) again to stop.')
    const tick = () => {
      setElapsed(performance.now() - rec.current.start)
      setRecCount(rec.current.evs.length)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [stop, setPhase])

  const play = useCallback(() => {
    if (phaseRef.current === 'rec') stop()
    const evs = phaseRef.current === 'rec' ? rec.current.evs : events
    if (!evs.length) {
      setHint('Record something first: press Record (or F8).')
      return
    }
    cancelAnimationFrame(raf.current)
    setPhase('play')
    setLit({})
    setHint('Replaying… press Stop, F10, or Esc three times to stop.')
    const total = evs[evs.length - 1].t + 400
    const maxRuns = loops === 'inf' ? Infinity : Number(loops)
    const sp = Number(speed)
    let start = performance.now()
    let i = 0
    let r = 1
    setRun(1)
    const tick = (now: number) => {
      const t = (now - start) * sp
      // fire every event up to t
      while (i < evs.length && evs[i].t <= t) {
        const e = evs[i]
        if (e.k === 'down') {
          ripple(e.x, e.y, false)
          setReplayed((n) => n + 1)
        }
        i++
      }
      // interpolate cursor between neighbours
      const a = evs[Math.max(0, i - 1)]
      const b = evs[Math.min(evs.length - 1, i)]
      const f = b.t === a.t ? 1 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))
      setGhost({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f })
      if (t >= total) {
        if (r >= maxRuns) {
          setGhost(null)
          setPhase('idle')
          setHint(`Done: ${maxRuns} run${maxRuns > 1 ? 's' : ''}. That's RePlay. Now imagine it on your whole Mac.`)
          return
        }
        r++
        setRun(r)
        start = now
        i = 0
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [events, loops, speed, ripple, stop, setPhase])

  // Pointer capture on the stage while recording
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const pos = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }
    }
    const move = (e: PointerEvent) => {
      if (phaseRef.current !== 'rec') return
      const p = pos(e)
      const evs = rec.current.evs
      const t = performance.now() - rec.current.start
      // thin out moves to ~60/s so long recordings stay small
      if (evs.length && evs[evs.length - 1].k === 'move' && t - evs[evs.length - 1].t < 16) return
      evs.push({ t, ...p, k: 'move' })
    }
    const down = (e: PointerEvent) => {
      const p = pos(e)
      if (phaseRef.current === 'rec') {
        rec.current.evs.push({ t: performance.now() - rec.current.start, ...p, k: 'down' })
      }
      if (phaseRef.current !== 'play') ripple(p.x, p.y, true)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', down)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', down)
    }
  }, [ripple])

  // Hotkeys, like the real app
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable
      const k = e.key
      if (k === 'Escape') {
        const now = performance.now()
        escTimes.current = [...escTimes.current.filter((t) => now - t < 1500), now]
        if (escTimes.current.length >= 3 && phaseRef.current !== 'idle') {
          escTimes.current = []
          stop()
        }
        return
      }
      if (k === 'F8' || (!typing && (k === 'r' || k === 'R'))) {
        if (k === 'F8') e.preventDefault()
        record()
      } else if (k === 'F9' || (!typing && (k === 'p' || k === 'P'))) {
        if (k === 'F9') e.preventDefault()
        play()
      } else if (k === 'F10' || (!typing && (k === 's' || k === 'S'))) {
        if (k === 'F10') e.preventDefault()
        stop()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [record, play, stop])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const clicks = events.filter((e) => e.k === 'down').length
  const status =
    phase === 'rec'
      ? `Recording · ${(elapsed / 1000).toFixed(1)}s · ${recCount} actions`
      : phase === 'play'
        ? `Replaying · run ${run}${loops === 'inf' ? '' : ` of ${loops}`} · ${speed}×`
        : events.length
          ? `Ready · ${events.length} actions · ${clicks} clicks`
          : 'Ready'

  return (
    <section id="try" className="relative px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          center
          eyebrow="Try it"
          title="Record yourself."
          muted="Watch it play back."
          body="This is a tiny version of RePlay running right in your browser. Record a few moves and clicks, then let the ghost cursor do them again."
        />

        <div className="reveal mt-14" style={d(160)}>
          <div className="lg overflow-hidden rounded-[32px] p-2 tab:p-3">
            {/* Floating control bar, like the app's */}
            <div className="flex flex-wrap items-center gap-2 px-2 pb-3 pt-1 tab:gap-3">
              <div className="flex items-center gap-1.5">
                <CtrlBtn label="Record" hotkey="F8" onClick={record} active={phase === 'rec'} tone="rec">
                  <span className={`size-3 rounded-full bg-rec ${phase === 'rec' ? 'pulse-rec' : ''}`} />
                </CtrlBtn>
                <CtrlBtn label="Play" hotkey="F9" onClick={play} active={phase === 'play'} tone="play" disabled={!events.length && phase !== 'rec'}>
                  <svg viewBox="0 0 10 10" className="ml-0.5 size-3" aria-hidden>
                    <path d="M2 1.2v7.6L8.6 5 2 1.2Z" fill="currentColor" />
                  </svg>
                </CtrlBtn>
                <CtrlBtn label="Stop" hotkey="F10" onClick={stop} disabled={phase === 'idle'}>
                  <span className="size-2.5 rounded-[3px] bg-current" />
                </CtrlBtn>
              </div>
              <span className="hidden h-6 w-px bg-white/10 tab:block" />
              <p className="min-w-0 flex-1 truncate text-[0.9rem] tabular-nums text-mist-200" aria-live="polite">
                <span className={`mr-2 inline-block size-2 rounded-full ${phase === 'rec' ? 'pulse-rec bg-rec' : phase === 'play' ? 'bg-coral' : 'bg-go'}`} />
                {status}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Segmented
                  label="Repeat"
                  value={loops}
                  onChange={setLoops}
                  options={[
                    { value: '1', label: '1×' },
                    { value: '3', label: '3×' },
                    { value: 'inf', label: '∞' },
                  ]}
                />
                <Segmented
                  label="Speed"
                  value={speed}
                  onChange={setSpeed}
                  options={[
                    { value: '1', label: '1×' },
                    { value: '2', label: '2×' },
                    { value: '4', label: '4×' },
                  ]}
                />
              </div>
            </div>

            {/* Stage */}
            <div
              ref={stage}
              className={`relative aspect-[16/10] w-full touch-none select-none overflow-hidden rounded-[24px] bg-[radial-gradient(120%_100%_at_30%_0%,#1a2140_0%,#0b0f1f_60%)] tab:aspect-[16/8] ${
                phase === 'rec' ? 'cursor-crosshair ring-2 ring-rec/60' : phase === 'play' ? 'cursor-not-allowed ring-2 ring-coral/50' : 'ring-1 ring-white/[0.06]'
              } transition-shadow`}
              role="application"
              aria-label="Recording area. Use Record, Play and Stop above."
            >
              <div
                aria-hidden
                className="absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:22px_22px]"
              />
              {TILES.map((t) => {
                const n = lit[t.id] ?? 0
                return (
                  <div
                    key={t.id}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
                    style={{ left: `${t.x}%`, top: `${t.y}%` }}
                  >
                    <span
                      key={n}
                      className={`lg flex size-[clamp(3rem,9vw,5.5rem)] items-center justify-center rounded-[22%] text-[clamp(0.7rem,1.4vw,0.95rem)] font-semibold ${
                        n ? 'text-white' : 'text-mist-400'
                      }`}
                      style={{
                        animation: n ? 'pop 420ms var(--ease-spring)' : undefined,
                        background: n ? 'linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,0) 60%), var(--loop-gradient)' : undefined,
                      }}
                    >
                      {t.label}
                    </span>
                    <span className="text-[11px] font-medium tabular-nums text-mist-500">{n ? `clicked ×${n}` : '\u00a0'}</span>
                  </div>
                )
              })}

              {ripples.map((r) => (
                <span key={r.id} className={`ripple ${r.me ? 'text-white/70' : 'text-coral'}`} style={{ left: `${r.x}%`, top: `${r.y}%` }} />
              ))}

              {ghost && (
                <div className="pointer-events-none absolute" style={{ left: `${ghost.x}%`, top: `${ghost.y}%`, transform: 'translate(-4px,-3px)' }}>
                  <Cursor className="size-7 text-coral drop-shadow-[0_0_12px_rgba(255,130,87,.7)]" fill="currentColor" stroke="#0a0e1d" strokeWidth={1.2} />
                </div>
              )}

              {phase === 'idle' && !events.length && (
                <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
                  <span className="rounded-full bg-black/40 px-4 py-2 text-[0.85rem] text-mist-200 backdrop-blur">Press Record to begin</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-3 text-center text-[0.95rem] text-mist-400 tab:flex-row tab:text-left">
            <p>{hint}</p>
            {replayed > 0 && (
              <p className="shrink-0 font-medium text-mist-200">
                <span className="text-loop font-bold tabular-nums">{replayed}</span> clicks replayed for you
              </p>
            )}
          </div>
          <p className="mt-2 text-center text-[0.85rem] text-mist-500 tab:text-left">
            Keys: <kbd className="keycap keycap-sm">F8</kbd> record · <kbd className="keycap keycap-sm">F9</kbd> play ·{' '}
            <kbd className="keycap keycap-sm">F10</kbd> or <kbd className="keycap keycap-sm">esc</kbd>×3 stop. On a MacBook,{' '}
            <kbd className="keycap keycap-sm">R</kbd> <kbd className="keycap keycap-sm">P</kbd> <kbd className="keycap keycap-sm">S</kbd> work here too.
          </p>
        </div>
      </div>
    </section>
  )
}

function CtrlBtn({
  label,
  hotkey,
  onClick,
  active,
  disabled,
  tone,
  children,
}: {
  label: string
  hotkey: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  tone?: 'rec' | 'play'
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      title={`${label} (${hotkey})`}
      className={`group flex h-10 items-center gap-2 rounded-full pl-3 pr-3.5 text-[0.88rem] font-semibold transition-[background,transform,opacity] duration-200 active:scale-95 disabled:opacity-35 ${
        active
          ? tone === 'rec'
            ? 'bg-rec/20 text-white shadow-[inset_0_0_0_1px_rgba(255,77,79,.5)]'
            : 'bg-coral/20 text-white shadow-[inset_0_0_0_1px_rgba(255,130,87,.5)]'
          : 'bg-white/[0.06] text-mist-50 hover:bg-white/[0.11]'
      }`}
    >
      <span className="flex size-4 items-center justify-center">{children}</span>
      {label}
      <span className="hidden rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-mist-400 tab:inline">{hotkey}</span>
    </button>
  )
}
