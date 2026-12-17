import type { CSSProperties, ReactNode } from 'react'
import {
  Beaker,
  Cursor,
  Display,
  FileJson,
  Gamepad,
  Gauge,
  Layers,
  Presentation,
  Shield,
  Stop,
  Sunrise,
  Table,
} from './Icons'

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

function SectionHead({ eyebrow, title, muted, body }: { eyebrow: string; title: string; muted: string; body?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow reveal text-coral">{eyebrow}</p>
      <h2 className="headline reveal mt-4 text-[clamp(2.1rem,5vw,3.6rem)]" style={d(60)}>
        {title}
        <br />
        <span className="text-mist-500">{muted}</span>
      </h2>
      {body && (
        <p className="lede reveal mt-5 max-w-xl text-[1.1rem] text-mist-400" style={d(120)}>
          {body}
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ How it works */

const steps = [
  { keys: ['F8'], title: 'Record', body: 'Press F8, then do the task once like you normally would. Clicks, drags, scrolling and typing are all captured.' },
  { keys: ['F8'], title: 'Stop', body: 'Press F8 again. Your recording is saved automatically, even if you quit RePlay.' },
  { keys: ['F9'], title: 'Replay', body: 'Press F9. RePlay runs it once, 5, 10 or 25 times, or on a loop until you stop it.' },
]

export function HowItWorks() {
  return (
    <section id="how" className="relative px-5 pb-24 pt-12 tab:px-8 tab:pb-32 tab:pt-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow="How it works" title="Three keys." muted="That's the whole manual." />

        <ol className="mt-14 grid gap-4 mid:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="panel reveal relative rounded-3xl p-7 tab:p-8" style={d(i * 90)}>
              <div className="flex items-center justify-between">
                <span className="keycap h-14 min-w-14 text-base">{s.keys[0]}</span>
                <span className="font-mono text-sm text-mist-500">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-2xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-mist-400">{s.body}</p>
            </li>
          ))}
        </ol>

        <div className="reveal mt-4 grid gap-4 mid:grid-cols-[1.4fr_1fr]" style={d(120)}>
          <div className="panel relative overflow-hidden rounded-3xl p-7 tab:p-8">
            <div className="loop-line absolute inset-x-0 top-0 h-px opacity-70" aria-hidden />
            <div className="flex flex-wrap items-center gap-3">
              <span className="keycap">F10</span>
              <span className="text-mist-500">or</span>
              <span className="keycap">esc</span>
              <span className="keycap">esc</span>
              <span className="keycap">esc</span>
            </div>
            <h3 className="mt-7 text-2xl font-semibold tracking-tight">The panic button is built in.</h3>
            <p className="mt-3 max-w-lg leading-relaxed text-mist-400">
              Mouse running wild? Press <strong className="font-semibold text-mist-200">Esc three times fast</strong>.
              It stops everything instantly, even mid-replay, and lets go of any key or click that was still held down.
            </p>
          </div>
          <div className="panel rounded-3xl p-7 tab:p-8">
            <div className="flex items-center gap-2">
              <span className="keycap">fn</span>
              <span className="text-xl text-mist-500">+</span>
              <span className="keycap">F8</span>
            </div>
            <h3 className="mt-7 text-2xl font-semibold tracking-tight">On a MacBook, hold fn.</h3>
            <p className="mt-3 leading-relaxed text-mist-400">
              Without fn, the top row changes brightness and volume. Or flip it for good in System Settings → Keyboard →
              Function Keys.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ Features */

function Feature({ icon, title, children, className = '', delay = 0 }: { icon: ReactNode; title: string; children: ReactNode; className?: string; delay?: number }) {
  return (
    <div className={`panel reveal flex flex-col rounded-3xl p-7 ${className}`} style={d(delay)}>
      <span className="flex size-11 items-center justify-center rounded-xl bg-white/[0.06] text-coral ring-1 ring-white/10">
        {icon}
      </span>
      <h3 className="mt-6 text-xl font-semibold tracking-tight">{title}</h3>
      <div className="mt-2.5 leading-relaxed text-mist-400">{children}</div>
    </div>
  )
}

export function Features() {
  return (
    <section id="features" className="relative px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Features"
          title="Small app."
          muted="Serious control."
          body="RePlay hides in your menu bar and uses almost no CPU or memory until you need it."
        />

        <div className="mt-14 grid gap-4 mid:grid-cols-6">
          {/* Big: playback options */}
          <div className="panel reveal relative overflow-hidden rounded-3xl p-7 tab:p-9 mid:col-span-4">
            <div className="loop-glow pointer-events-none absolute -right-24 -top-24 size-80 rounded-full blur-2xl" aria-hidden />
            <h3 className="relative text-2xl font-semibold tracking-tight tab:text-3xl">Loop it forever, or exactly 25 times.</h3>
            <p className="relative mt-3 max-w-md leading-relaxed text-mist-400">
              Pick how many times, how fast, and how long to wait between runs. Change it any time from the menu bar or the
              ⚙ button.
            </p>
            <dl className="relative mt-8 grid gap-6 tab:grid-cols-3">
              <div>
                <dt className="text-sm font-medium text-mist-500">Repeat</dt>
                <dd className="mt-3 flex flex-wrap gap-1.5">
                  {['1', '5', '10', '25', '∞'].map((v) => (
                    <span
                      key={v}
                      className={`rounded-lg px-2.5 py-1 text-sm font-semibold tabular-nums ${
                        v === '∞' ? 'bg-coral/90 text-ink-950' : 'bg-white/[0.07] text-mist-200'
                      }`}
                    >
                      {v}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-mist-500">Speed</dt>
                <dd className="mt-3">
                  <div className="relative h-1.5 rounded-full bg-white/10">
                    <div className="loop-line absolute inset-y-0 left-0 w-[38%] rounded-full" />
                    <div className="absolute left-[38%] top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
                  </div>
                  <div className="mt-2.5 flex justify-between text-xs tabular-nums text-mist-500">
                    <span>0.5x</span>
                    <span className="text-mist-200">2x</span>
                    <span>10x</span>
                  </div>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-mist-500">Pause between loops</dt>
                <dd className="mt-3 flex gap-1.5">
                  {['0s', '1s', '3s', '5s'].map((v, i) => (
                    <span key={v} className={`rounded-lg px-2.5 py-1 text-sm font-semibold tabular-nums ${i === 1 ? 'bg-white/20 text-white' : 'bg-white/[0.07] text-mist-200'}`}>
                      {v}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </div>

          <Feature icon={<Shield />} title="Private by design" className="mid:col-span-2" delay={80}>
            RePlay has no internet code at all. Your recordings stay on your Mac, and the whole app is open source on GitHub.
          </Feature>

          <Feature icon={<Cursor />} title="Records everything" className="mid:col-span-2">
            Mouse moves, left and right clicks, double-clicks, drags, scrolling, and keys with
            <span className="mt-3 flex gap-1.5">
              {['⌘', '⇧', '⌥', '⌃'].map((k) => (
                <span key={k} className="keycap keycap-sm">
                  {k}
                </span>
              ))}
            </span>
          </Feature>
          <Feature icon={<Layers />} title="A bar that stays out of the way" className="mid:col-span-2" delay={80}>
            The floating control bar sits on top without stealing focus from the app you're using, and remembers where you
            dragged it.
          </Feature>
          <Feature icon={<FileJson />} title="Save and reuse" className="mid:col-span-2" delay={160}>
            Save recordings as files in Documents/RePlay and open them later. Your last one is kept automatically.
          </Feature>

          <Feature icon={<Display />} title="Any Mac setup" className="mid:col-span-3">
            Works with multiple displays and Retina screens, on Apple Silicon and Intel Macs running macOS 13 or later.
          </Feature>
          <Feature icon={<Gauge />} title="Stops on a dime" className="mid:col-span-3" delay={80}>
            F10 or Esc Esc Esc stops recording or playback instantly. Esc presses used to stop a recording are left out of
            it.
          </Feature>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ Use cases */

const uses = [
  {
    icon: <Layers />,
    title: 'Batch the boring stuff',
    body: 'Exporting, resizing or renaming files one by one in an app with no batch button? Record one, replay the rest.',
    eg: 'Export 200 photos',
  },
  {
    icon: <Table />,
    title: 'Data entry',
    body: 'Copy a value, tab to the next field, paste, press Return. Record it once and let RePlay grind through the list.',
    eg: 'Fill a spreadsheet column',
  },
  {
    icon: <Beaker />,
    title: 'Test your own app',
    body: 'Building a website or app? Click through the same sign-up flow 50 times to catch the bug that shows up on try 37.',
    eg: 'Stress-test a form',
  },
  {
    icon: <Gamepad />,
    title: 'Idle and clicker games',
    body: 'Automate the grind in single-player idle games. Check the rules first: online games often ban macros.',
    eg: 'Farm while you study',
  },
  {
    icon: <Presentation />,
    title: 'Flawless demos',
    body: 'Record a perfect walkthrough of your project once, then replay it live without a single misclick.',
    eg: 'Science fair, class demo',
  },
  {
    icon: <Sunrise />,
    title: 'Same setup, every day',
    body: 'Open the same apps, tabs and windows in the same spots every morning with one key press.',
    eg: 'One-key morning routine',
  },
]

export function UseCases() {
  return (
    <section id="uses" className="relative px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          eyebrow="Use cases"
          title="If you've done it twice,"
          muted="let RePlay do it next."
        />
        <ul className="mt-14 grid gap-4 tab:grid-cols-2 wide:grid-cols-3">
          {uses.map((u, i) => (
            <li key={u.title} className="panel reveal group flex flex-col rounded-3xl p-7 transition-colors duration-300 hover:border-white/15" style={d((i % 3) * 80)}>
              <span className="flex size-11 items-center justify-center rounded-xl bg-white/[0.06] text-coral ring-1 ring-white/10 transition-transform duration-300 group-hover:-rotate-6">
                {u.icon}
              </span>
              <h3 className="mt-6 text-xl font-semibold tracking-tight">{u.title}</h3>
              <p className="mt-2.5 flex-1 leading-relaxed text-mist-400">{u.body}</p>
              <p className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-mist-200">
                <span className="loop-line h-px w-5" aria-hidden />
                {u.eg}
              </p>
            </li>
          ))}
        </ul>
        <p className="reveal mt-8 max-w-3xl text-[0.95rem] leading-relaxed text-mist-500">
          <Stop className="mr-1.5 inline size-4 -translate-y-px text-mist-400" />
          Good to know: RePlay replays to the same spots on screen. If a window moves or a page loads slowly, clicks can
          miss, so keep windows where they were or slow the speed down.
        </p>
      </div>
    </section>
  )
}
