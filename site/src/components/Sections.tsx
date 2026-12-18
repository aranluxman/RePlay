import type { ReactNode } from 'react'
import { Beaker, Cursor, Display, FileJson, Gamepad, Layers, Presentation, Shield, Stop, Sunrise, Table } from './Icons'
import { GlassCard, SectionHead} from './ui'
import { d } from '../lib/style'

/* ------------------------------------------------------------------ Features (bento) */

function IconChip({ children }: { children: ReactNode }) {
  return (
    <span className="relative flex size-12 items-center justify-center rounded-2xl text-white shadow-[0_8px_24px_-6px_rgba(235,83,147,.55)] [background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,0)_60%),var(--loop-gradient)]">
      {children}
    </span>
  )
}

function Feature({ icon, title, children, className = '', delay = 0 }: { icon: ReactNode; title: string; children: ReactNode; className?: string; delay?: number }) {
  return (
    <GlassCard className={`reveal flex flex-col rounded-[28px] p-7 ${className}`} style={d(delay)}>
      <IconChip>{icon}</IconChip>
      <h3 className="mt-6 text-xl font-semibold tracking-tight">{title}</h3>
      <div className="mt-2.5 leading-relaxed text-mist-400">{children}</div>
    </GlassCard>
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
          <GlassCard tilt={3} className="reveal overflow-hidden rounded-[32px] p-7 tab:p-9 mid:col-span-4">
            <div className="loop-glow pointer-events-none absolute -right-24 -top-24 size-80 rounded-full blur-2xl" aria-hidden />
            <h3 className="text-2xl font-semibold tracking-tight tab:text-3xl">Loop it forever, or exactly 25 times.</h3>
            <p className="mt-3 max-w-md leading-relaxed text-mist-400">
              Pick how many times, how fast, and how long to wait between runs. Change it any time from the menu bar or the ⚙ button.
            </p>
            <dl className="mt-8 grid gap-6 tab:grid-cols-3">
              <div>
                <dt className="text-sm font-medium text-mist-500">Repeat</dt>
                <dd className="mt-3 flex flex-wrap gap-1.5">
                  {['1', '5', '10', '25', '∞'].map((v) => (
                    <span
                      key={v}
                      className={`rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${
                        v === '∞' ? 'text-white [background:var(--loop-gradient)]' : 'bg-white/[0.07] text-mist-200'
                      }`}
                    >
                      {v}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-mist-500">Speed</dt>
                <dd className="mt-4">
                  <div className="relative h-1.5 rounded-full bg-white/10">
                    <div className="loop-line absolute inset-y-0 left-0 w-[38%] rounded-full" />
                    <div className="absolute left-[38%] top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,.5)]" />
                  </div>
                  <div className="mt-3 flex justify-between text-xs tabular-nums text-mist-500">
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
                    <span key={v} className={`rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${i === 1 ? 'bg-white/20 text-white' : 'bg-white/[0.07] text-mist-200'}`}>
                      {v}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </GlassCard>

          <Feature icon={<Shield className="size-6" />} title="Private by design" className="mid:col-span-2" delay={80}>
            RePlay has no internet code at all. Your recordings stay on your Mac, and the whole app is open source on GitHub.
          </Feature>

          {/* Panic button */}
          <GlassCard tilt={3} className="reveal overflow-hidden rounded-[32px] p-7 tab:p-8 mid:col-span-3">
            <div className="loop-line absolute inset-x-0 top-0 h-px opacity-70" aria-hidden />
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="keycap">F10</span>
              <span className="text-mist-500">or</span>
              <span className="keycap">esc</span>
              <span className="keycap">esc</span>
              <span className="keycap">esc</span>
            </div>
            <h3 className="mt-7 text-2xl font-semibold tracking-tight">The panic button is built in.</h3>
            <p className="mt-3 max-w-lg leading-relaxed text-mist-400">
              Mouse running wild? Press <strong className="font-semibold text-mist-200">Esc three times fast</strong>. It stops
              everything instantly, even mid-replay, and lets go of any key or click that was still held down.
            </p>
          </GlassCard>

          <GlassCard tilt={3} className="reveal rounded-[32px] p-7 tab:p-8 mid:col-span-3" style={d(80)}>
            <div className="flex items-center gap-2">
              <span className="keycap">fn</span>
              <span className="text-xl text-mist-500">+</span>
              <span className="keycap">F8</span>
            </div>
            <h3 className="mt-7 text-2xl font-semibold tracking-tight">On a MacBook, hold fn.</h3>
            <p className="mt-3 leading-relaxed text-mist-400">
              Without fn, the top row changes brightness and volume. Or flip it for good in System Settings → Keyboard → Function Keys.
            </p>
          </GlassCard>

          <Feature icon={<Cursor className="size-6" />} title="Records everything" className="mid:col-span-2">
            Mouse moves, left and right clicks, double-clicks, drags, scrolling, and keys with
            <span className="mt-3 flex gap-1.5">
              {['⌘', '⇧', '⌥', '⌃'].map((k) => (
                <span key={k} className="keycap keycap-sm">
                  {k}
                </span>
              ))}
            </span>
          </Feature>
          <Feature icon={<Layers className="size-6" />} title="A bar that stays out of the way" className="mid:col-span-2" delay={80}>
            The floating control bar sits on top without stealing focus from the app you're using, and remembers where you dragged it.
          </Feature>
          <Feature icon={<FileJson className="size-6" />} title="Save and reuse" className="mid:col-span-2" delay={160}>
            Save recordings as files in Documents/RePlay and open them later. Your last one is kept automatically.
          </Feature>
          <Feature icon={<Display className="size-6" />} title="Any Mac setup" className="mid:col-span-6 mid:flex-row mid:items-center mid:gap-6 [&>h3]:mt-0">
            Works with multiple displays and Retina screens, on Apple Silicon and Intel Macs running macOS 13 or later.
          </Feature>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ Use cases */

const uses = [
  { icon: <Layers />, title: 'Batch the boring stuff', body: 'Exporting, resizing or renaming files one by one in an app with no batch button? Record one, replay the rest.', eg: 'Export 200 photos' },
  { icon: <Table />, title: 'Data entry', body: 'Copy a value, tab to the next field, paste, press Return. Record it once and let RePlay grind through the list.', eg: 'Fill a spreadsheet column' },
  { icon: <Beaker />, title: 'Test your own app', body: 'Building a website or app? Click through the same sign-up flow 50 times to catch the bug that shows up on try 37.', eg: 'Stress-test a form' },
  { icon: <Gamepad />, title: 'Idle and clicker games', body: 'Automate the grind in single-player idle games. Check the rules first: online games often ban macros.', eg: 'Farm while you study' },
  { icon: <Presentation />, title: 'Flawless demos', body: 'Record a perfect walkthrough of your project once, then replay it live without a single misclick.', eg: 'Science fair, class demo' },
  { icon: <Sunrise />, title: 'Same setup, every day', body: 'Open the same apps, tabs and windows in the same spots every morning with one key press.', eg: 'One-key morning routine' },
]

export function UseCases() {
  return (
    <section id="uses" className="relative px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow="Use cases" title="If you've done it twice," muted="let RePlay do it next." />
        <ul className="mt-14 grid gap-4 tab:grid-cols-2 wide:grid-cols-3">
          {uses.map((u, i) => (
            <GlassCard as="li" key={u.title} className="reveal group flex flex-col rounded-[28px] p-7" style={d((i % 3) * 80)}>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/[0.07] text-coral ring-1 ring-white/10 transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-110">
                {u.icon}
              </span>
              <h3 className="mt-6 text-xl font-semibold tracking-tight">{u.title}</h3>
              <p className="mt-2.5 flex-1 leading-relaxed text-mist-400">{u.body}</p>
              <p className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-mist-200">
                <span className="loop-line h-px w-5 transition-[width] duration-500 group-hover:w-10" aria-hidden />
                {u.eg}
              </p>
            </GlassCard>
          ))}
        </ul>
        <p className="reveal mt-8 max-w-3xl text-[0.95rem] leading-relaxed text-mist-500">
          <Stop className="mr-1.5 inline size-4 -translate-y-px text-mist-400" />
          Good to know: RePlay replays to the same spots on screen. If a window moves or a page loads slowly, clicks can miss, so
          keep windows where they were or slow the speed down.
        </p>
      </div>
    </section>
  )
}
