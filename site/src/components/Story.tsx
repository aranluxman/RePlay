import { useLayoutEffect, useRef, useState } from 'react'
import { useScrollProgress } from '../lib/hooks'
import { Cursor } from './Icons'

/*
  A pinned, scroll-scrubbed story. The section is 320vh tall; its inner stage is sticky,
  and scroll progress p (0..1) drives everything: no timers, so scrolling back rewinds it.

    0.00–0.34  Record  — a cursor draws the path, click marks appear as it passes them
    0.34–0.67  Replay  — a ghost cursor retraces the recorded path, clicks ripple again
    0.67–1.00  Loop    — the run repeats faster and faster, the counter climbs to ∞
*/

const PATH =
  'M70 300 C 120 220, 150 120, 220 110 S 330 160, 360 210 S 420 300, 480 250 S 560 110, 520 80'
const CLICKS = [0.18, 0.47, 0.74, 0.98] // fractions along the path where the user clicked
const CHAPTERS = [
  { key: 'F8', title: 'Record', body: 'Press F8 and do the task once, the normal way. Every move, click and keystroke is captured.' },
  { key: 'F9', title: 'Replay', body: 'Press F9. RePlay moves the mouse and presses the keys exactly as you did.' },
  { key: '∞', title: 'Loop', body: 'Once, 25 times, or until you press F10. Up to 10× faster, with a pause between runs if you like.' },
]

type Pt = { x: number; y: number }
const SAMPLES = 240
const RIPPLE = 0.08 // how far past a click (in path fraction) its ripple lasts

/** Linear interpolation between pre-measured samples: no DOM reads during render. */
function pointAt(samples: Pt[], f: number): Pt | undefined {
  if (!samples.length) return undefined
  const x = Math.min(1, Math.max(0, f)) * SAMPLES
  const i = Math.min(SAMPLES - 1, Math.floor(x))
  const a = samples[i]
  const b = samples[i + 1]
  const t = x - i
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const sub = (p: number, a: number, b: number) => clamp((p - a) / (b - a))

export function Story() {
  const section = useRef<HTMLElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const p = useScrollProgress(section)
  // Measure the path once: its length, the click points, and 240 samples to place the cursor.
  const [geo, setGeo] = useState<{ len: number; clicks: Pt[]; samples: Pt[] }>({ len: 0, clicks: [], samples: [] })
  useLayoutEffect(() => {
    const el = pathRef.current
    if (!el) return
    const L = el.getTotalLength()
    const at = (f: number) => {
      const q = el.getPointAtLength(f * L)
      return { x: q.x, y: q.y }
    }
    setGeo({ len: L, clicks: CLICKS.map(at), samples: Array.from({ length: SAMPLES + 1 }, (_, i) => at(i / SAMPLES)) })
  }, [])
  const { len, clicks: clickPts, samples } = geo

  const rec = sub(p, 0.04, 0.32)
  const play = sub(p, 0.38, 0.64)
  const loop = sub(p, 0.7, 0.98)
  const chapter = p < 0.35 ? 0 : p < 0.68 ? 1 : 2

  // Where the visible cursor is along the path (0..1) and how many loops have run.
  let along = rec
  let runs = 0
  if (chapter === 1) along = play
  if (chapter === 2) {
    // accelerate: run count grows quadratically with scroll
    const total = loop * loop * 25
    runs = Math.floor(total)
    along = total % 1
  }
  const cursor = pointAt(samples, along) ?? { x: 70, y: 300 }

  // Ripples are derived, not timed: each click mark rings while the cursor is just past it.
  // Scrolling back plays them in reverse, for free.
  const ripples =
    chapter === 0
      ? []
      : CLICKS.map((f, i) => ({ i, k: (along - f) / RIPPLE })).filter((r) => r.k >= 0 && r.k < 1 && clickPts[r.i])

  const ch = CHAPTERS[chapter]
  const counter = chapter < 2 ? (chapter === 1 ? 1 : 0) : Math.min(25, runs + 1)

  return (
    <section id="story" ref={section} className="relative h-[320vh]">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden px-5 tab:px-8">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 wide:grid-cols-[0.9fr_1.1fr] wide:gap-16">
          {/* Copy */}
          <div>
            <p className="eyebrow inline-flex items-center gap-2 text-coral">
              <span className="loop-line inline-block h-px w-6" aria-hidden />
              How it works
            </p>
            <h2 className="headline mt-4 text-[clamp(2.2rem,5.2vw,3.9rem)]">
              Three keys.
              <br />
              <span className="text-mist-500">That's the whole manual.</span>
            </h2>

            <ol className="mt-10 space-y-3">
              {CHAPTERS.map((c, i) => {
                const on = i === chapter
                const done = i < chapter
                return (
                  <li
                    key={c.title}
                    className={`flex gap-4 rounded-3xl p-4 transition-[background,opacity,transform] duration-500 ease-[var(--ease-out-soft)] ${
                      on ? 'lg translate-x-0 opacity-100' : done ? 'opacity-55' : 'opacity-40'
                    }`}
                  >
                    <span className="keycap h-12 min-w-12 shrink-0 text-base" data-down={on}>
                      {c.key}
                    </span>
                    <span>
                      <span className="block text-xl font-semibold tracking-tight">{c.title}</span>
                      <span
                        className={`grid text-mist-400 transition-[grid-template-rows,opacity] duration-500 ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                      >
                        <span className="overflow-hidden pt-1 leading-relaxed">{c.body}</span>
                      </span>
                    </span>
                  </li>
                )
              })}
            </ol>
            <p className="sr-only" aria-live="polite">
              {ch.title}
            </p>
          </div>

          {/* Stage */}
          <div className="lg relative w-full overflow-hidden rounded-[28px]" aria-hidden>
            {/* window chrome */}
            <div className="flex h-9 items-center gap-1.5 border-b border-white/[0.06] px-4">
              <span className="size-2.5 rounded-full bg-[#ff5f57]/80" />
              <span className="size-2.5 rounded-full bg-[#febc2e]/80" />
              <span className="size-2.5 rounded-full bg-[#28c840]/80" />
              <span className="ml-auto flex items-center gap-2 rounded-full bg-black/30 px-3 py-1 text-[11px] font-medium tabular-nums text-white/80">
                <span
                  className={`size-1.5 rounded-full ${chapter === 0 ? 'pulse-rec bg-rec' : chapter === 1 ? 'bg-coral' : 'bg-orchid'}`}
                />
                {chapter === 0 ? `Recording · ${Math.round(rec * 48)} actions` : chapter === 1 ? 'Replaying · run 1' : `Looping · run ${counter}${counter >= 25 ? '+' : ''}`}
              </span>
            </div>

            <div className="relative aspect-[600/364] w-full">
            <svg viewBox="0 0 600 364" className="absolute inset-0 size-full">
              <defs>
                <linearGradient id="story-grad" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0" stopColor="#ff9550" />
                  <stop offset="0.5" stopColor="#eb5393" />
                  <stop offset="1" stopColor="#d849c4" />
                </linearGradient>
                <filter id="story-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>

              {/* faint grid */}
              <g stroke="rgba(255,255,255,.04)">
                {Array.from({ length: 11 }, (_, i) => (
                  <line key={`v${i}`} x1={i * 60} y1="0" x2={i * 60} y2="364" />
                ))}
                {Array.from({ length: 7 }, (_, i) => (
                  <line key={`h${i}`} x1="0" y1={i * 60} x2="600" y2={i * 60} />
                ))}
              </g>

              {/* recorded path: drawn during Record, fully lit afterwards */}
              <path d={PATH} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
              <path
                ref={pathRef}
                d={PATH}
                fill="none"
                stroke="url(#story-grad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={len || 1}
                strokeDashoffset={len ? len * (1 - rec) : 1}
                opacity={chapter === 0 ? 1 : 0.55}
              />
              {chapter > 0 && (
                <path
                  d={PATH}
                  fill="none"
                  stroke="url(#story-grad)"
                  strokeWidth="8"
                  filter="url(#story-glow)"
                  strokeDasharray={`${len * 0.12} ${len}`}
                  strokeDashoffset={-len * along + len * 0.12}
                />
              )}

              {/* click marks */}
              {clickPts.map((pt, i) => {
                const shown = chapter > 0 || rec >= CLICKS[i]
                return (
                  <g key={i} style={{ transition: 'opacity 300ms, transform 400ms var(--ease-spring)', transformOrigin: `${pt.x}px ${pt.y}px`, transform: shown ? 'scale(1)' : 'scale(0.3)', opacity: shown ? 1 : 0 }}>
                    <circle cx={pt.x} cy={pt.y} r="13" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.25)" />
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#fff" />
                  </g>
                )
              })}
            </svg>

            {/* ripples + cursor live in HTML so they can use CSS animations; positions are % of the SVG box */}
            <div className="absolute inset-0">
              {ripples.map((r) => (
                <span
                  key={r.i}
                  className="absolute size-[34px] rounded-full border-2 border-coral"
                  style={{
                    left: `${(clickPts[r.i].x / 600) * 100}%`,
                    top: `${(clickPts[r.i].y / 364) * 100}%`,
                    transform: `translate(-50%,-50%) scale(${0.3 + r.k * 2})`,
                    opacity: 1 - r.k,
                  }}
                />
              ))}
              <div
                className="absolute"
                style={{ left: `${(cursor.x / 600) * 100}%`, top: `${(cursor.y / 364) * 100}%`, transform: 'translate(-4px,-3px)' }}
              >
                <Cursor
                  className={`size-6 drop-shadow-[0_2px_6px_rgba(0,0,0,.6)] ${chapter === 0 ? 'text-white' : 'text-coral'}`}
                  fill="currentColor"
                  stroke="#0a0e1d"
                  strokeWidth={1.2}
                />
                {chapter > 0 && (
                  <span className="absolute left-5 top-5 whitespace-nowrap rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-coral backdrop-blur">
                    RePlay
                  </span>
                )}
              </div>
            </div>

            </div>

            {/* loop counter */}
            <div
              className={`absolute bottom-5 right-5 flex items-baseline gap-1 rounded-2xl bg-black/35 px-4 py-2 backdrop-blur-md transition-opacity duration-500 ${chapter === 2 ? 'opacity-100' : 'opacity-0'}`}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-mist-400">Runs</span>
              <span className="ml-2 text-3xl font-bold tabular-nums tracking-tight">
                {counter >= 25 ? <span className="text-loop">∞</span> : `×${counter}`}
              </span>
            </div>

            {/* progress hairline */}
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.05]">
              <div className="loop-line h-full" style={{ width: `${p * 100}%` }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
