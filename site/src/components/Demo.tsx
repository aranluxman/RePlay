import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '../lib/hooks'
import { LoopMark } from './Icons'

/*
  A pure function of one clock `t` (seconds, 0..CYCLE). Every frame we derive
  the whole scene from `t`, so the loop is seamless and can be frozen for
  reduced motion.

  Story: in a photo app, record Export -> Save -> Next photo once (F8 ... F8),
  then replay it at 2x three times (F9), then stop (F10). Exported photos pile
  up in the tray: the "do it once, done forever" promise, shown not told.
*/

const REC_START = 1.2
const REC_LEN = 4.8
const PLAY_START = 7.0
const SPEED = 2
const LOOP_LEN = REC_LEN / SPEED
const LOOPS = 3
const PLAY_END = PLAY_START + LOOP_LEN * LOOPS
const CYCLE = PLAY_END + 2.6
const ACTIONS = 52

// Recorded cursor path: [rec-time s, x %, y %] in stage coordinates.
const BTN = {
  export: { x: 55, y: 11.6 },
  next: { x: 64.2, y: 11.6 },
  save: { x: 57.2, y: 43.6 },
}
const REST = { x: 82, y: 60 }
const KEYS: [number, number, number][] = [
  [0, REST.x, REST.y],
  [1.0, BTN.export.x, BTN.export.y],
  [1.2, BTN.export.x, BTN.export.y],
  [2.05, BTN.save.x, BTN.save.y],
  [2.35, BTN.save.x, BTN.save.y],
  [3.25, BTN.next.x, BTN.next.y],
  [3.55, BTN.next.x, BTN.next.y],
  [REC_LEN, REST.x, REST.y],
]
const CLICKS = [
  { r: 1.1, kind: 'export' as const },
  { r: 2.2, kind: 'save' as const },
  { r: 3.4, kind: 'next' as const },
]

const ease = (s: number) => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2)

function cursorAt(r: number) {
  const rr = Math.max(0, Math.min(REC_LEN, r))
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, x0, y0] = KEYS[i]
    const [t1, x1, y1] = KEYS[i + 1]
    if (rr <= t1) {
      const e = ease((rr - t0) / (t1 - t0 || 1))
      // Work in screen space, then bend the path a little: hands move in gentle arcs, not rulers.
      const dX = (x1 - x0) * 1.6
      const dY = y1 - y0
      const b = Math.sin(Math.PI * e) * 0.1
      return { x: x0 + (dX * e - dY * b) / 1.6, y: y0 + dY * e + dX * b }
    }
  }
  return { x: REST.x, y: REST.y }
}

// Every click in the cycle, in absolute time.
const EVENTS = [
  ...CLICKS.map((c) => ({ t: REC_START + c.r, kind: c.kind })),
  ...Array.from({ length: LOOPS }, (_, l) =>
    CLICKS.map((c) => ({ t: PLAY_START + l * LOOP_LEN + c.r / SPEED, kind: c.kind })),
  ).flat(),
]

const PRESSES = [
  { key: 'F8', t: 1.0 },
  { key: 'F8', t: REC_START + REC_LEN },
  { key: 'F9', t: PLAY_START - 0.1 },
  { key: 'F10', t: PLAY_END },
]

type Phase = 'idle' | 'rec' | 'saved' | 'play' | 'stopped'

function derive(t: number) {
  const phase: Phase =
    t < REC_START ? 'idle' : t < REC_START + REC_LEN ? 'rec' : t < PLAY_START ? 'saved' : t < PLAY_END ? 'play' : 'stopped'

  let r = REC_LEN
  let loop = 0
  if (phase === 'idle') r = 0
  else if (phase === 'rec') r = t - REC_START
  else if (phase === 'play') {
    const p = (t - PLAY_START) * SPEED
    loop = Math.floor(p / REC_LEN) + 1
    r = p % REC_LEN
  }

  const past = EVENTS.filter((e) => e.t <= t)
  const lastExport = [...past].reverse().find((e) => e.kind === 'export')
  const lastSave = [...past].reverse().find((e) => e.kind === 'save')
  const dialogOpen = !!lastExport && (!lastSave || lastSave.t < lastExport.t)
  const photo = past.filter((e) => e.kind === 'next').length
  const exported = past.filter((e) => e.kind === 'save').length
  const pressed = EVENTS.find((e) => Math.abs(e.t - t) < 0.11)?.kind
  const lastClick = past[past.length - 1]
  const ripple = lastClick && t - lastClick.t < 0.5 ? { at: BTN[lastClick.kind], p: (t - lastClick.t) / 0.5 } : null
  const down = new Set(PRESSES.filter((k) => t >= k.t && t < k.t + 0.28).map((k) => k.key))

  return { phase, r, loop, dialogOpen, photo, exported, pressed, ripple, down, cursor: cursorAt(r) }
}

function status(s: ReturnType<typeof derive>) {
  switch (s.phase) {
    case 'idle':
      return { label: 'Ready', detail: 'press F8 to record' }
    case 'rec':
      return { label: 'Recording', detail: `0:0${Math.floor(s.r)} · ${Math.round((s.r / REC_LEN) * ACTIONS)} actions` }
    case 'saved':
      return { label: 'Saved', detail: `0:0${Math.floor(REC_LEN)} · ${ACTIONS} actions` }
    case 'play':
      return { label: 'Playing', detail: `loop ${s.loop} · ${SPEED}x speed` }
    case 'stopped':
      return { label: 'Stopped', detail: `${LOOPS} loops done` }
  }
}

const CAPTIONS: Record<Phase, string> = {
  idle: 'Get ready',
  rec: 'Recording: export one photo by hand',
  saved: 'Saved. Now let RePlay take over',
  play: 'Replaying at 2x. Hands off',
  stopped: 'Four photos exported. You did one',
}

// ---------------------------------------------------------------------------

const PALETTES = [
  ['#ffb36b', '#ff7a6b', '#3b2a5a', '#25204a', '#171433'], // dusk
  ['#9ed8ff', '#5fa8f0', '#2f5d8f', '#1e3f66', '#142a47'], // noon
  ['#ffd2a1', '#f58fa8', '#7b4a8f', '#4b2f6b', '#2a1b45'], // pink hour
  ['#c3f0d0', '#7cc4a4', '#2f6b5e', '#1f4a44', '#13302f'], // forest
  ['#ffe2a8', '#ffb067', '#b4553f', '#6e2f35', '#3a1a26'], // canyon
]

function Photo({ i, className = '' }: { i: number; className?: string }) {
  const [s1, s2, m1, m2, m3] = PALETTES[i % PALETTES.length]
  const id = `ph${i}`
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s2} />
          <stop offset="1" stopColor={s1} />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill={`url(#${id}s)`} />
      <circle cx={40 + ((i * 37) % 80)} cy={42} r="11" fill="#fff" opacity=".85" />
      <path d={`M0 70 L30 ${48 + (i % 3) * 4} L55 62 L88 40 L120 60 L160 46 V100 H0Z`} fill={m1} />
      <path d={`M0 82 L40 64 L72 76 L104 58 L136 74 L160 66 V100 H0Z`} fill={m2} />
      <path d="M0 92 L50 80 L96 90 L160 78 V100 H0Z" fill={m3} />
    </svg>
  )
}

function MenuBarIcon({ phase }: { phase: Phase }) {
  if (phase === 'rec')
    return (
      <span className="relative flex size-[1.5cqw] items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-rec/60" />
        <span className="relative size-[1cqw] rounded-full bg-rec" />
      </span>
    )
  if (phase === 'play')
    return (
      <svg viewBox="0 0 10 10" className="size-[1.25cqw] text-coral" aria-hidden>
        <path d="M2 1.2v7.6L8.6 5 2 1.2Z" fill="currentColor" />
      </svg>
    )
  return <LoopMark className="size-[1.5cqw] text-white" strokeWidth={2.2} />
}

function ToolbarButton({ label, active, style }: { label: string; active: boolean; style: CSSProperties }) {
  return (
    <span
      style={style}
      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[0.5cqw] border px-[1cqw] py-[0.35cqw] text-[1.05cqw] font-medium transition-colors duration-100 ${
        active ? 'border-white/30 bg-white/25 text-white' : 'border-white/10 bg-white/[0.07] text-white/80'
      }`}
    >
      {label}
    </span>
  )
}

function Stage({ t }: { t: number }) {
  const s = derive(t)
  const st = status(s)
  const replaying = s.phase === 'play'

  // Trail: what the recorder captured.
  const upto = s.phase === 'idle' ? 0 : s.phase === 'rec' ? s.r : REC_LEN
  const pts: string[] = []
  for (let r = 0; r <= upto; r += 0.04) {
    const p = cursorAt(r)
    pts.push(`${p.x.toFixed(2)},${p.y.toFixed(2)}`)
  }
  const comet: string[] = []
  if (replaying) {
    for (let r = Math.max(0, s.r - 0.9); r <= s.r; r += 0.03) {
      const p = cursorAt(r)
      comet.push(`${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    }
  }

  return (
    <div className="@container relative aspect-[16/10] w-full overflow-hidden rounded-[1.2cqw] bg-ink-900 font-sans select-none">
      {/* wallpaper */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_85%_100%,rgba(216,73,196,.35),transparent_60%),radial-gradient(55%_60%_at_10%_0%,rgba(255,149,80,.28),transparent_60%),linear-gradient(160deg,#1b2242,#0b1020)]" />

      {/* menu bar */}
      <div className="absolute inset-x-0 top-0 flex h-[4.4%] items-center justify-between bg-black/30 px-[1.6cqw] text-[1.05cqw] text-white/90 backdrop-blur-md">
        <div className="flex items-center gap-[1.6cqw]">
          <span className="font-semibold">Darkroom</span>
          <span className="text-white/75">File</span>
          <span className="text-white/75">Edit</span>
          <span className="text-white/75">Image</span>
          <span className="text-white/75">Window</span>
        </div>
        <div className="flex items-center gap-[1.4cqw]">
          <span className={`flex items-center rounded-[0.4cqw] px-[0.4cqw] py-[0.15cqw] ${s.phase === 'rec' ? 'bg-rec/20' : ''}`}>
            <MenuBarIcon phase={s.phase} />
          </span>
          <span className="flex h-[1cqw] w-[2cqw] items-center rounded-[0.25cqw] border border-white/60 p-[0.15cqw]">
            <span className="h-full w-3/4 rounded-[0.1cqw] bg-white/85" />
          </span>
          <span className="tabular-nums">Thu 9:41</span>
        </div>
      </div>

      {/* app window */}
      <div className="absolute left-[5%] top-[7.6%] h-[79%] w-[66%] overflow-hidden rounded-[1cqw] border border-white/10 bg-[#1c2138] shadow-[0_2cqw_5cqw_rgba(0,0,0,.55)]">
        <div className="absolute inset-x-0 top-0 h-[10.4%] border-b border-white/[0.06] bg-white/[0.04]">
          <div className="absolute left-[2.2%] top-1/2 flex -translate-y-1/2 gap-[0.6cqw]">
            <span className="size-[1cqw] rounded-full bg-[#ff5f57]" />
            <span className="size-[1cqw] rounded-full bg-[#febc2e]" />
            <span className="size-[1cqw] rounded-full bg-[#28c840]" />
          </div>
          <span className="absolute left-[13%] top-1/2 -translate-y-1/2 text-[1.1cqw] font-semibold text-white/85">
            Summer trip <span className="font-normal text-white/45">· IMG_04{12 + s.photo}.jpg</span>
          </span>
        </div>
        {/* photo */}
        <div className="absolute left-[3%] right-[3%] top-[13.5%] h-[63%] overflow-hidden rounded-[0.6cqw]">
          <Photo i={s.photo} className="size-full" />
          {s.dialogOpen && <div className="absolute inset-0 bg-black/35" />}
        </div>
        {/* tray */}
        <div className="absolute inset-x-[3%] bottom-[3%] flex h-[16%] items-center gap-[0.8cqw] rounded-[0.6cqw] border border-white/[0.06] bg-black/20 px-[1cqw]">
          <span className="mr-[0.6cqw] text-[1cqw] font-medium text-white/55">
            Exported <span className="tabular-nums text-white/85">{s.exported}</span>
          </span>
          {Array.from({ length: s.exported }, (_, i) => (
            <span key={i} className="animate-[pop_.45s_cubic-bezier(.22,1,.36,1)] h-[72%] aspect-[16/10] overflow-hidden rounded-[0.35cqw] ring-1 ring-white/15">
              <Photo i={i} className="size-full" />
            </span>
          ))}
        </div>
        {/* export sheet */}
        <div
          className={`absolute left-[46%] top-[10.4%] h-[40%] w-[42%] origin-top rounded-b-[0.8cqw] border border-t-0 border-white/10 bg-[#262c48] px-[1.6cqw] pb-[1.4cqw] pt-[1.3cqw] shadow-[0_1.5cqw_3cqw_rgba(0,0,0,.5)] transition-[transform,opacity] duration-200 ${
            s.dialogOpen ? 'scale-y-100 opacity-100' : 'pointer-events-none scale-y-0 opacity-0'
          }`}
        >
          <p className="text-[1.15cqw] font-semibold text-white/90">Export photo</p>
          <div className="mt-[1cqw] space-y-[0.6cqw] text-[1cqw] text-white/60">
            <div className="flex justify-between rounded-[0.4cqw] bg-black/25 px-[0.8cqw] py-[0.45cqw]">
              <span>Format</span>
              <span className="text-white/85">JPEG</span>
            </div>
            <div className="flex justify-between rounded-[0.4cqw] bg-black/25 px-[0.8cqw] py-[0.45cqw]">
              <span>Size</span>
              <span className="text-white/85">Full</span>
            </div>
          </div>
        </div>
      </div>

      {/* sheet + toolbar buttons are placed in stage coordinates so the cursor lands exactly on them */}
      {s.dialogOpen && (
        <>
          <span
            style={{ left: `${BTN.save.x - 9}%`, top: `${BTN.save.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[0.5cqw] bg-white/10 px-[1cqw] py-[0.35cqw] text-[1.05cqw] text-white/75"
          >
            Cancel
          </span>
          <span
            style={{ left: `${BTN.save.x}%`, top: `${BTN.save.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[0.5cqw] px-[1.2cqw] py-[0.35cqw] text-[1.05cqw] font-semibold text-white transition-colors ${
              s.pressed === 'save' ? 'bg-[#2a6fe0]' : 'bg-[#3b82f6]'
            }`}
          >
            Save
          </span>
        </>
      )}
      <ToolbarButton label="Export" active={s.pressed === 'export'} style={{ left: `${BTN.export.x}%`, top: `${BTN.export.y}%` }} />
      <ToolbarButton label="Next ›" active={s.pressed === 'next'} style={{ left: `${BTN.next.x}%`, top: `${BTN.next.y}%` }} />

      {/* recorded path */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        <defs>
          <linearGradient id="trail" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff9550" />
            <stop offset=".6" stopColor="#eb5393" />
            <stop offset="1" stopColor="#d849c4" />
          </linearGradient>
        </defs>
        {pts.length > 1 && (
          <polyline
            points={pts.join(' ')}
            fill="none"
            stroke={s.phase === 'rec' ? '#ff6b5f' : 'url(#trail)'}
            strokeOpacity={s.phase === 'rec' ? 0.9 : 0.4}
            strokeWidth={2}
            strokeDasharray={s.phase === 'rec' ? undefined : '1 5'}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {comet.length > 1 && (
          <polyline
            points={comet.join(' ')}
            fill="none"
            stroke="url(#trail)"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{ filter: 'drop-shadow(0 0 6px rgba(235,83,147,.8))' }}
          />
        )}
      </svg>

      {/* click ripple */}
      {s.ripple && (
        <span
          className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
          style={{
            left: `${s.ripple.at.x}%`,
            top: `${s.ripple.at.y}%`,
            width: `${2 + s.ripple.p * 5}%`,
            opacity: 1 - s.ripple.p,
            borderColor: replaying ? '#eb5393' : '#ff6b5f',
          }}
        />
      )}

      {/* cursor */}
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute w-[2.3%]"
        style={{
          left: `${s.cursor.x}%`,
          top: `${s.cursor.y}%`,
          transform: `translate(-18%, -10%) scale(${s.pressed ? 0.88 : 1})`,
          filter: replaying ? 'drop-shadow(0 0 0.7cqw rgba(235,83,147,.95))' : 'drop-shadow(0 0.2cqw 0.3cqw rgba(0,0,0,.5))',
        }}
        aria-hidden
      >
        <path d="M4.5 2.5v17.2l4.6-4.4 3 6.9 3-1.3-3-6.8 6.4-.2L4.5 2.5Z" fill="#fff" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>

      {/* RePlay floating bar */}
      <div className="absolute bottom-[3.4%] left-1/2 flex h-[7.4%] -translate-x-1/2 items-center gap-[0.9cqw] rounded-full border border-white/10 bg-[#11162b]/80 pl-[0.9cqw] pr-[1.6cqw] shadow-[0_1cqw_3cqw_rgba(0,0,0,.45)] backdrop-blur-xl">
        <span className={`flex size-[3cqw] items-center justify-center rounded-full ${s.phase === 'rec' ? 'bg-rec/25' : 'bg-white/[0.06]'}`}>
          <span className="size-[1.2cqw] rounded-full bg-rec" />
        </span>
        <span className={`flex size-[3cqw] items-center justify-center rounded-full ${replaying ? 'bg-coral/25' : 'bg-white/[0.06]'}`}>
          <svg viewBox="0 0 10 10" className="ml-[0.15cqw] size-[1.2cqw] text-white" aria-hidden>
            <path d="M2 1.2v7.6L8.6 5 2 1.2Z" fill="currentColor" />
          </svg>
        </span>
        <span className="flex size-[3cqw] items-center justify-center rounded-full bg-white/[0.06]">
          <span className="size-[1cqw] rounded-[0.2cqw] bg-white/85" />
        </span>
        <span className="mx-[0.3cqw] h-[45%] w-px bg-white/15" />
        <span className="whitespace-nowrap text-[1.15cqw] tabular-nums text-white/85">
          <span className={`font-semibold ${s.phase === 'rec' ? 'text-[#ff8a85]' : replaying ? 'text-[#ffa07a]' : 'text-white'}`}>{st.label}</span>
          <span className="text-white/55"> · {st.detail}</span>
        </span>
      </div>
    </div>
  )
}

function Keys({ down }: { down: Set<string> }) {
  const any = down.size > 0
  return (
    <div className="flex items-end justify-center gap-2.5 tab:gap-3" aria-hidden>
      <span className="keycap mb-[1.6rem]" data-down={any}>fn</span>
      {[
        ['F8', 'Record'],
        ['F9', 'Replay'],
        ['F10', 'Stop'],
      ].map(([k, label]) => (
        <span key={k} className="flex flex-col items-center gap-2">
          <span className="keycap" data-down={down.has(k)}>
            {k}
          </span>
          <span className="text-[0.75rem] font-medium text-mist-500">{label}</span>
        </span>
      ))}
    </div>
  )
}

export function Demo() {
  const reduced = useReducedMotion()
  const [t, setT] = useState(reduced ? PLAY_START + LOOP_LEN * 1.62 : 0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (reduced) {
      setT(PLAY_START + LOOP_LEN * 1.62)
      return
    }
    let raf = 0
    let last = 0
    let visible = false
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      setT((v) => (v + dt) % CYCLE)
      raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      last = 0
      if (visible && !document.hidden) raf = requestAnimationFrame(tick)
    })
    if (ref.current) io.observe(ref.current)
    const onVis = () => {
      cancelAnimationFrame(raf)
      last = 0
      if (visible && !document.hidden) raf = requestAnimationFrame(tick)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [reduced])

  const s = derive(t)

  return (
    <section id="demo" className="relative px-4 pb-24 pt-10 tab:px-8 tab:pb-32">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow reveal text-coral">See it work</p>
        <h2 className="headline reveal mt-4 text-[clamp(2.1rem,5vw,3.6rem)]" style={{ '--d': '60ms' } as CSSProperties}>
          You export one photo.
          <br />
          <span className="text-mist-500">RePlay exports the rest.</span>
        </h2>
        <p className="lede reveal mx-auto mt-5 max-w-xl text-[1.1rem] text-mist-400" style={{ '--d': '120ms' } as CSSProperties}>
          This is RePlay on a MacBook: the ↻ icon lives in your menu bar, and a small control bar floats on top of
          whatever app you're using.
        </p>
      </div>

      <div ref={ref} className="reveal mx-auto mt-14 max-w-5xl" style={{ '--d': '160ms' } as CSSProperties}>
        <figure
          role="img"
          aria-label="Animated demo: RePlay records a user exporting one photo in a photo app, then replays the same clicks three times at double speed, exporting three more photos automatically."
          className="m-0"
        >
          {/* MacBook */}
          <div className="relative rounded-[22px] border border-white/10 bg-[#05070e] p-[1.6%] shadow-[0_40px_120px_-30px_rgba(235,83,147,.35),0_30px_80px_-20px_rgba(0,0,0,.8)]">
            <div className="absolute left-1/2 top-[1.6%] z-10 h-[3.1%] w-[11%] -translate-x-1/2 rounded-b-[10px] bg-[#05070e]" />
            <Stage t={t} />
          </div>
          <div className="mx-auto h-3 w-[104%] -translate-x-[2%] rounded-b-[14px] rounded-t-[3px] bg-gradient-to-b from-[#2a3150] to-[#141a30] tab:h-4" />
          <div className="mx-auto h-1.5 w-[18%] rounded-b-lg bg-[#0f1426]" />
        </figure>

        <div className="mt-10 flex flex-col items-center gap-5 tab:flex-row tab:justify-between">
          <Keys down={s.down} />
          <p className="flex items-center gap-3 text-[0.95rem] text-mist-400" aria-hidden>
            <span
              className={`size-2 rounded-full ${s.phase === 'rec' ? 'bg-rec' : s.phase === 'play' ? 'bg-coral' : 'bg-mist-500'}`}
            />
            <span className="min-w-[17rem] text-left">{CAPTIONS[s.phase]}</span>
          </p>
        </div>
      </div>
    </section>
  )
}
