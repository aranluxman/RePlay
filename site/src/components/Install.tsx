import type { ReactNode } from 'react'
import { DOWNLOAD_URL, GITHUB_URL } from '../config'
import { FirstOpenSteps } from './FirstOpen'
import { Download, LoopMark } from './Icons'
import { Btn, SectionHead} from './ui'
import { d } from '../lib/style'

/* --------------------------------------------------------------- tiny macOS illustrations (dark glass) */

function Mini({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`lg overflow-hidden rounded-2xl ${className}`} aria-hidden>
      <div className="flex h-7 items-center gap-1.5 border-b border-white/[0.06] px-3">
        <span className="size-2.5 rounded-full bg-[#ff5f57]/85" />
        <span className="size-2.5 rounded-full bg-[#febc2e]/85" />
        <span className="size-2.5 rounded-full bg-[#28c840]/85" />
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

function AppTile({ label, highlight = false, ghost = false }: { label: string; highlight?: boolean; ghost?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-1.5 ${ghost ? 'opacity-40' : ''}`}>
      {highlight ? (
        <img src="/app-icon-256.png" alt="" className="size-11 rounded-[10px] shadow-[0_6px_18px_rgba(235,83,147,.35)]" />
      ) : (
        <span className="size-11 rounded-[10px] bg-white/[0.08]" />
      )}
      <span className={`text-[11px] ${highlight ? 'font-semibold text-mist-50' : 'text-mist-500'}`}>{label}</span>
    </div>
  )
}

function DragToApps() {
  return (
    <Mini>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col items-center gap-2">
          <span className="text-[11px] font-medium text-mist-500">Downloads</span>
          <AppTile label="RePlay" highlight />
        </div>
        <svg viewBox="0 0 120 30" className="h-6 flex-1 text-coral" aria-hidden>
          <path d="M4 22 C40 2, 80 2, 108 16" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          <path d="M100 9l9 7-11 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="flex flex-col items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/10">
          <span className="text-[11px] font-medium text-mist-400">Applications</span>
          <div className="flex gap-2">
            <AppTile label="Notes" ghost />
            <AppTile label="RePlay" highlight />
          </div>
        </div>
      </div>
    </Mini>
  )
}

function OpenAnyway() {
  return (
    <Mini>
      <p className="text-[12px] font-semibold text-mist-50">Privacy &amp; Security</p>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] p-3 ring-1 ring-white/10">
        <span className="text-[12px] leading-snug text-mist-400">“RePlay” was blocked to protect your Mac.</span>
        <span className="shrink-0 rounded-lg bg-white/[0.12] px-2.5 py-1 text-[12px] font-semibold text-mist-50 ring-1 ring-white/15">
          Open Anyway
        </span>
      </div>
    </Mini>
  )
}

function Permissions() {
  return (
    <Mini>
      <ul className="space-y-2.5">
        {[
          ['Accessibility', 'Replays clicks and keys, runs the hotkeys'],
          ['Input Monitoring', 'Records your mouse and keyboard'],
        ].map(([name, why]) => (
          <li key={name} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5 ring-1 ring-white/10">
            <span className="flex items-center gap-2.5">
              <img src="/app-icon-256.png" alt="" className="size-6 rounded-md" />
              <span>
                <span className="block text-[13px] font-semibold text-mist-50">{name}</span>
                <span className="block text-[11px] text-mist-500">{why}</span>
              </span>
            </span>
            <span className="relative h-5 w-9 shrink-0 rounded-full bg-go">
              <span className="absolute right-0.5 top-0.5 size-4 rounded-full bg-white shadow" />
            </span>
          </li>
        ))}
      </ul>
    </Mini>
  )
}

function MenuBar() {
  return (
    <div className="lg overflow-hidden rounded-2xl" aria-hidden>
      <div className="flex h-8 items-center justify-end gap-4 bg-black/30 px-4 text-[12px] text-white/90">
        <span className="flex items-center rounded bg-white/20 px-1.5 py-0.5">
          <LoopMark className="size-4" strokeWidth={2.2} />
        </span>
        <span className="tabular-nums">Thu 9:41</span>
      </div>
      <div className="flex justify-end p-3">
        <ul className="w-52 rounded-xl bg-[rgba(30,36,64,.85)] p-1 text-[12.5px] text-mist-200 shadow-xl ring-1 ring-white/10 backdrop-blur">
          <li className="rounded-lg bg-[linear-gradient(120deg,#ff8257,#eb5393)] px-2.5 py-1 text-white">
            Record <span className="float-right text-white/80">F8</span>
          </li>
          <li className="rounded-lg px-2.5 py-1">Play <span className="float-right text-mist-500">F9</span></li>
          <li className="rounded-lg px-2.5 py-1">Stop <span className="float-right text-mist-500">F10</span></li>
          <li className="my-1 h-px bg-white/10" />
          <li className="rounded-lg px-2.5 py-1">✓ Loop Until Stopped</li>
          <li className="rounded-lg px-2.5 py-1">Speed <span className="float-right text-mist-500">›</span></li>
        </ul>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- step layout */

function Step({ n, title, children, visual, delay = 0 }: { n: number; title: string; children: ReactNode; visual?: ReactNode; delay?: number }) {
  return (
    <li className="group/step reveal relative grid min-w-0 gap-6 pb-14 pl-14 last:pb-0 tab:pl-16 wide:grid-cols-[1fr_17.5rem] wide:gap-8" style={d(delay)}>
      <span className="lg absolute left-0 top-0 flex size-10 items-center justify-center rounded-full text-[15px] font-semibold text-mist-50">
        <span>{n}</span>
      </span>
      <span className="absolute bottom-0 left-5 top-12 w-px bg-gradient-to-b from-white/15 to-white/[0.03] group-last/step:hidden" aria-hidden />
      <div className="min-w-0">
        <h3 className="pt-1.5 text-xl font-semibold tracking-tight text-mist-50">{title}</h3>
        <div className="mt-3 space-y-3 leading-relaxed text-mist-400 [&_b]:font-semibold [&_b]:text-mist-50 [&_strong]:text-mist-50">{children}</div>
      </div>
      {visual && <div className="min-w-0 self-start">{visual}</div>}
    </li>
  )
}

/* --------------------------------------------------------------- section */

const needs = [
  ['A Mac on macOS 13 Ventura or newer', 'Most Macs from 2017 or later'],
  ['Apple Silicon or Intel', 'M1, M2, M3, M4 or Intel: one download works on all'],
  ['Your Mac password', 'macOS asks for it when you turn on permissions'],
  ['About 2 minutes', 'Download, drag, allow, done'],
]

export function Install() {
  return (
    <section id="install" className="relative px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto grid max-w-6xl gap-14 wide:grid-cols-[22rem_1fr] wide:gap-16">
        <aside className="min-w-0 wide:sticky wide:top-24 wide:self-start">
          <SectionHead eyebrow="Install" title="Up and running" muted="in two minutes." />
          <div className="lg reveal mt-8 rounded-[28px] p-6" style={d(120)}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-mist-50">What you need</h3>
              <span className="rounded-full bg-go/15 px-2.5 py-0.5 text-[12px] font-semibold text-go">Free</span>
            </div>
            <ul className="mt-4 space-y-4">
              {needs.map(([title, sub]) => (
                <li key={title} className="flex gap-3">
                  <svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-go" aria-hidden>
                    <circle cx="10" cy="10" r="9" fill="currentColor" opacity=".16" />
                    <path d="m6 10.3 2.6 2.6L14 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>
                    <span className="block text-[15px] font-medium text-mist-50">{title}</span>
                    <span className="block text-[13.5px] text-mist-500">{sub}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Btn href={DOWNLOAD_URL} size="lg" icon={<Download className="size-5" strokeWidth={2.2} />} className="mt-6 w-full">
              Download RePlay.zip
            </Btn>
          </div>
        </aside>

        <ol className="min-w-0 wide:pt-2">
          <Step n={1} title="Download and unzip">
            <p>
              Click <b>Download RePlay.zip</b>. It lands in your Downloads folder. Double-click the zip to unzip it.
            </p>
          </Step>
          <Step n={2} title="Drag RePlay into Applications" visual={<DragToApps />}>
            <p>
              Open Finder, then drag <b>RePlay</b> from Downloads into your <b>Applications</b> folder.
            </p>
          </Step>
          <Step n={3} title="Open RePlay from Applications" visual={<OpenAnyway />}>
            <p id="first-open" className="scroll-mt-24">
              Double-click RePlay. If you see <strong>“RePlay” Not Opened</strong>, follow these steps.
            </p>
            <div className="lg rounded-2xl p-5 text-mist-200 [&_a]:text-coral [&_li]:marker:text-coral">
              <FirstOpenSteps />
            </div>
            <p className="text-sm">
              If macOS says RePlay is damaged or will harm your Mac, stop and{' '}
              <a href="https://support.apple.com/en-us/102445" className="text-coral underline underline-offset-4">
                check Apple’s guidance
              </a>
              .
            </p>
          </Step>
          <Step n={4} title="Turn on two permissions" visual={<Permissions />}>
            <p>
              RePlay opens a window asking for two permissions. Click <b>Open Settings</b> next to each one and switch RePlay on.
            </p>
            <p>
              If RePlay asks to restart, click <b>Restart RePlay</b>. If macOS asks about your Documents folder, click{' '}
              <b>Allow</b>: that's where recordings are saved.
            </p>
          </Step>
          <Step n={5} title="Look for ↻ in your menu bar" visual={<MenuBar />}>
            <p>That's RePlay. Try it now:</p>
            <ol className="list-decimal space-y-1.5 pl-5 marker:text-mist-500">
              <li>Open TextEdit and click into a new document.</li>
              <li>
                Press <kbd className="keycap keycap-sm">fn</kbd> <kbd className="keycap keycap-sm">F8</kbd>, type a sentence, click
                somewhere, and press <kbd className="keycap keycap-sm">fn</kbd> <kbd className="keycap keycap-sm">F8</kbd> again.
              </li>
              <li>
                Press <kbd className="keycap keycap-sm">fn</kbd> <kbd className="keycap keycap-sm">F9</kbd> and watch it type itself.
                Press <kbd className="keycap keycap-sm">esc</kbd> three times to stop.
              </li>
            </ol>
          </Step>
        </ol>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- FAQ */

const faqs: { q: string; a: ReactNode }[] = [
  {
    q: 'Why does my Mac say “RePlay” Not Opened?',
    a: (
      <>
        Apple hasn’t notarized this version. If you trust the download and know it hasn’t been altered, click{' '}
        <strong>Done</strong>, then go to <strong>System Settings → Privacy &amp; Security</strong> and click{' '}
        <strong>Open Anyway</strong> next to RePlay.{' '}
        <a href="#first-open" className="font-medium text-coral underline underline-offset-4">
          See all the steps
        </a>
        .
      </>
    ),
  },
  {
    q: 'Does RePlay send anything over the internet?',
    a: 'No. RePlay has no networking code at all. Recordings are saved as files on your Mac, in Documents/RePlay, and never leave it.',
  },
  {
    q: 'Can it record my passwords?',
    a: 'When you type in a password field, macOS turns on "secure input", which blocks recording. Still, recordings store every key you type as plain text, so don\'t record yourself typing passwords.',
  },
  {
    q: "F8 just changes my brightness or music. What's wrong?",
    a: 'On a MacBook, hold fn while pressing F8, F9 or F10. To skip fn forever, turn on System Settings → Keyboard → Keyboard Shortcuts → Function Keys → "Use F1, F2, etc. keys as standard function keys".',
  },
  {
    q: 'The replay clicked in the wrong spot.',
    a: 'RePlay replays to the same screen positions, not to buttons. If a window moved or a page loaded slower than when you recorded, clicks can miss. Keep windows in the same place, slow the speed down, or add a pause between loops.',
  },
  {
    q: 'Recording or hotkeys stopped working after an update.',
    a: 'macOS treats each new version as a new app. Open System Settings → Privacy & Security → Accessibility (and Input Monitoring), select RePlay, click –, then add it again with + or reopen RePlay and use its permissions window.',
  },
  {
    q: "Is there anything it can't record?",
    a: "Trackpad gestures like pinch, swiping between spaces and Mission Control aren't recorded. If you change your display arrangement after recording, clicks can land in the wrong place.",
  },
  {
    q: 'How do I uninstall it?',
    a: 'Quit RePlay from its menu bar icon, then drag it from Applications to the Trash. Your saved recordings are in Documents/RePlay if you want to delete those too.',
  },
]

export function FAQ() {
  return (
    <section id="faq" className="relative px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 wide:grid-cols-[22rem_1fr] wide:gap-16">
        <div>
          <SectionHead eyebrow="FAQ" title="Questions friends" muted="asked first." />
          <p className="reveal mt-5 leading-relaxed text-mist-400" style={d(160)}>
            Ask the chat in the corner, or open an issue on{' '}
            <a href={`${GITHUB_URL}/issues`} className="font-medium text-coral underline underline-offset-2">
              GitHub
            </a>
            .
          </p>
        </div>
        <div className="reveal space-y-3" style={d(80)}>
          {faqs.map((f, i) => (
            <details key={f.q} className="faq lg group rounded-3xl" open={i === 0}>
              <summary className="flex items-center justify-between gap-4 rounded-3xl px-6 py-5 text-[1.05rem] font-semibold tracking-tight text-mist-50">
                <span>{f.q}</span>
                <span className="faq__icon flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-mist-200" aria-hidden>
                  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M8 3v10M3 8h10" />
                  </svg>
                </span>
              </summary>
              <p className="px-6 pb-6 leading-relaxed text-mist-400 [&_strong]:text-mist-50">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
