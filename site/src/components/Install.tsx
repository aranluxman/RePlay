import { useState, type CSSProperties, type ReactNode } from 'react'
import { downloadIcon, checkIcon, copyIcon } from '@raydenui/ui/icons'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Badge, Button, Tab, Tabs } from '@raydenui/ui'
import { DOWNLOAD_URL, GITHUB_URL, QUARANTINE_FIX } from '../config'
import { LoopMark } from './Icons'

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/* --------------------------------------------------------------- tiny macOS illustrations */

function Mini({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-xl border border-grey-200 bg-white shadow-[0_1px_2px_rgba(16,25,40,.05)] ${className}`} aria-hidden>
      <div className="flex h-7 items-center gap-1.5 border-b border-grey-100 bg-grey-75 px-3">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

function AppTile({ label, highlight = false, ghost = false }: { label: string; highlight?: boolean; ghost?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-1.5 ${ghost ? 'opacity-40' : ''}`}>
      {highlight ? (
        <img src="/app-icon-256.png" alt="" className="size-11 rounded-[10px] shadow-md" />
      ) : (
        <span className="size-11 rounded-[10px] bg-grey-100" />
      )}
      <span className={`text-[11px] ${highlight ? 'font-semibold text-grey-800' : 'text-grey-400'}`}>{label}</span>
    </div>
  )
}

function DragToApps() {
  return (
    <Mini>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col items-center gap-2">
          <span className="text-[11px] font-medium text-grey-400">Downloads</span>
          <AppTile label="RePlay" highlight />
        </div>
        <svg viewBox="0 0 120 30" className="h-6 flex-1 text-primary-500" aria-hidden>
          <path d="M4 22 C40 2, 80 2, 108 16" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          <path d="M100 9l9 7-11 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="flex flex-col items-center gap-2 rounded-lg bg-grey-50 px-3 py-2 ring-1 ring-grey-200">
          <span className="text-[11px] font-medium text-grey-500">Applications</span>
          <div className="flex gap-2">
            <AppTile label="Notes" ghost />
            <AppTile label="RePlay" highlight />
          </div>
        </div>
      </div>
    </Mini>
  )
}

function RightClickMenu() {
  return (
    <Mini>
      <div className="flex items-start gap-4">
        <AppTile label="RePlay" highlight />
        <ul className="w-40 rounded-lg border border-grey-200 bg-white p-1 text-[13px] text-grey-700 shadow-lg">
          <li className="rounded-md bg-primary-500 px-2.5 py-1 font-medium text-white">Open</li>
          <li className="px-2.5 py-1">Show Package Contents</li>
          <li className="my-1 h-px bg-grey-100" />
          <li className="px-2.5 py-1 text-grey-400">Move to Trash</li>
        </ul>
      </div>
    </Mini>
  )
}

function OpenAnyway() {
  return (
    <Mini>
      <p className="text-[12px] font-semibold text-grey-800">Privacy &amp; Security</p>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-grey-50 p-3 ring-1 ring-grey-200">
        <span className="text-[12px] leading-snug text-grey-600">“RePlay” was blocked to protect your Mac.</span>
        <span className="shrink-0 rounded-md bg-white px-2.5 py-1 text-[12px] font-semibold text-grey-800 ring-1 ring-grey-300">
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
          <li key={name} className="flex items-center justify-between gap-3 rounded-lg bg-grey-50 px-3 py-2.5 ring-1 ring-grey-200">
            <span className="flex items-center gap-2.5">
              <img src="/app-icon-256.png" alt="" className="size-6 rounded-md" />
              <span>
                <span className="block text-[13px] font-semibold text-grey-800">{name}</span>
                <span className="block text-[11px] text-grey-500">{why}</span>
              </span>
            </span>
            <span className="relative h-5 w-9 shrink-0 rounded-full bg-[#34c759]">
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
    <div className="overflow-hidden rounded-xl border border-grey-200 bg-white" aria-hidden>
      <div className="flex h-8 items-center justify-end gap-4 bg-grey-800 px-4 text-[12px] text-white/90">
        <span className="flex items-center rounded bg-white/20 px-1.5 py-0.5">
          <LoopMark className="size-4" strokeWidth={2.2} />
        </span>
        <span className="tabular-nums">Thu 9:41</span>
      </div>
      <div className="flex justify-end p-3">
        <ul className="w-52 rounded-lg border border-grey-200 bg-white p-1 text-[12.5px] text-grey-700 shadow-lg">
          <li className="rounded-md bg-primary-500 px-2.5 py-1 text-white">Record <span className="float-right text-white/80">F8</span></li>
          <li className="rounded-md px-2.5 py-1">Play <span className="float-right text-grey-400">F9</span></li>
          <li className="rounded-md px-2.5 py-1">Stop <span className="float-right text-grey-400">F10</span></li>
          <li className="my-1 h-px bg-grey-100" />
          <li className="rounded-md px-2.5 py-1">✓ Loop Until Stopped</li>
          <li className="rounded-md px-2.5 py-1">Speed <span className="float-right text-grey-400">›</span></li>
        </ul>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- step layout */

function Step({ n, title, children, visual, delay = 0 }: { n: number; title: string; children: ReactNode; visual?: ReactNode; delay?: number }) {
  return (
    <li className="group/step reveal relative grid min-w-0 gap-6 pb-14 pl-14 last:pb-0 tab:pl-16 wide:grid-cols-[1fr_17.5rem] wide:gap-8" style={d(delay)}>
      <span className="absolute left-0 top-0 flex size-10 items-center justify-center rounded-full bg-grey-900 text-[15px] font-semibold text-white">
        {n}
      </span>
      <span className="absolute bottom-0 left-5 top-12 w-px bg-grey-200 group-last/step:hidden" aria-hidden />
      <div className="min-w-0">
        <h3 className="pt-1.5 text-xl font-semibold tracking-tight text-grey-900">{title}</h3>
        <div className="mt-3 space-y-3 leading-relaxed text-grey-600">{children}</div>
      </div>
      {visual && <div className="min-w-0 self-start">{visual}</div>}
    </li>
  )
}

function CopyCommand() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(QUARANTINE_FIX)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-grey-900 p-1.5 pl-4">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-2 font-mono text-[13px] text-[#ffd0b8]">{QUARANTINE_FIX}</code>
      <Button variant="grey" size="sm" icon={copied ? checkIcon : copyIcon} iconPosition="leading" onClick={copy} aria-live="polite">
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  )
}

function FirstOpen() {
  const [os, setOs] = useState('15')
  return (
    <>
      <p>RePlay isn't from the App Store, so the first time macOS asks you to confirm. Which macOS do you have?</p>
      <Tabs variant="pill" value={os} onValueChange={setOs} className="!mt-4">
        <Tab value="15">macOS 15 Sequoia or newer</Tab>
        <Tab value="13">macOS 13 or 14</Tab>
      </Tabs>
      {os === '15' ? (
        <ol className="list-decimal space-y-1.5 pl-5 marker:text-grey-400">
          <li>Double-click RePlay. macOS says it can't be opened. Click <b className="text-grey-800">Done</b>.</li>
          <li>Open <b className="text-grey-800">System Settings → Privacy &amp; Security</b>.</li>
          <li>Scroll down and click <b className="text-grey-800">Open Anyway</b> next to RePlay, then confirm with your password or Touch ID.</li>
        </ol>
      ) : (
        <ol className="list-decimal space-y-1.5 pl-5 marker:text-grey-400">
          <li>In Applications, <b className="text-grey-800">right-click</b> (or Control-click) RePlay.</li>
          <li>Choose <b className="text-grey-800">Open</b>, then click <b className="text-grey-800">Open</b> again.</li>
        </ol>
      )}
      <p className="text-[0.95rem] text-grey-500">
        Not sure? Click the Apple menu → <b className="font-semibold text-grey-700">About This Mac</b>. You only do this once.
      </p>
    </>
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
    <section id="install" className="paper px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto grid max-w-6xl gap-14 wide:grid-cols-[22rem_1fr] wide:gap-16">
        <aside className="min-w-0 wide:sticky wide:top-24 wide:self-start">
          <p className="eyebrow reveal text-primary-500">Install</p>
          <h2 className="headline reveal mt-4 text-[clamp(2.1rem,5vw,3.2rem)] text-grey-900" style={d(60)}>
            Up and running in two minutes.
          </h2>
          <div className="reveal mt-8 rounded-2xl border border-grey-200 bg-white p-6 shadow-[0_1px_2px_rgba(16,25,40,.05)]" style={d(120)}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-grey-900">What you need</h3>
              <Badge color="success" type="accent" size="sm">
                Free
              </Badge>
            </div>
            <ul className="mt-4 space-y-4">
              {needs.map(([title, sub]) => (
                <li key={title} className="flex gap-3">
                  <svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-success-500" aria-hidden>
                    <circle cx="10" cy="10" r="9" fill="currentColor" opacity=".14" />
                    <path d="m6 10.3 2.6 2.6L14 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>
                    <span className="block text-[15px] font-medium text-grey-800">{title}</span>
                    <span className="block text-[13.5px] text-grey-500">{sub}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Button as="a" href={DOWNLOAD_URL} variant="primary" size="lg" icon={downloadIcon} iconPosition="leading" className="mt-6 w-full">
              Download RePlay.zip
            </Button>
          </div>
        </aside>

        <ol className="min-w-0 wide:pt-2">
          <Step n={1} title="Download and unzip">
            <p>
              Click <b className="text-grey-800">Download RePlay.zip</b>. It lands in your Downloads folder. Double-click the zip to
              unzip it.
            </p>
          </Step>
          <Step n={2} title="Drag RePlay into Applications" visual={<DragToApps />}>
            <p>
              Open Finder, then drag <b className="text-grey-800">RePlay</b> from Downloads into your <b className="text-grey-800">Applications</b> folder.
            </p>
          </Step>
          <Step n={3} title="Open it the first time" visual={<div className="space-y-3"><OpenAnyway /><RightClickMenu /></div>}>
            <FirstOpen />
            <div className="!mt-6 rounded-xl border border-grey-200 bg-white p-4">
              <p className="text-[15px] text-grey-700">
                <b className="text-grey-900">macOS says RePlay is "damaged"?</b> It isn't. Open the <b>Terminal</b> app, paste this,
                press Return, then open RePlay again:
              </p>
              <div className="mt-3">
                <CopyCommand />
              </div>
            </div>
          </Step>
          <Step n={4} title="Turn on two permissions" visual={<Permissions />}>
            <p>
              RePlay opens a window asking for two permissions. Click <b className="text-grey-800">Open Settings</b> next to each one
              and switch RePlay on.
            </p>
            <p>
              If RePlay asks to restart, click <b className="text-grey-800">Restart RePlay</b>. If macOS asks about your Documents
              folder, click <b className="text-grey-800">Allow</b>: that's where recordings are saved.
            </p>
          </Step>
          <Step n={5} title="Look for ↻ in your menu bar" visual={<MenuBar />}>
            <p>That's RePlay. Try it now:</p>
            <ol className="list-decimal space-y-1.5 pl-5 marker:text-grey-400">
              <li>Open TextEdit and click into a new document.</li>
              <li>
                Press <kbd className="keycap keycap-sm keycap-light">fn</kbd> <kbd className="keycap keycap-sm keycap-light">F8</kbd>, type a sentence, click somewhere,
                and press <kbd className="keycap keycap-sm keycap-light">fn</kbd> <kbd className="keycap keycap-sm keycap-light">F8</kbd> again.
              </li>
              <li>
                Press <kbd className="keycap keycap-sm keycap-light">fn</kbd> <kbd className="keycap keycap-sm keycap-light">F9</kbd> and watch it type itself. Press{' '}
                <kbd className="keycap keycap-sm keycap-light">esc</kbd> three times to stop.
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
    q: 'Why does my Mac warn me about RePlay? Is it safe?',
    a: (
      <>
        Apple charges developers $99 a year to "notarize" apps. RePlay is a free project that isn't notarized, so macOS asks
        you to confirm once. The code is fully open on{' '}
        <a href={GITHUB_URL} className="font-medium text-primary-500 underline underline-offset-2">GitHub</a>, so anyone can
        check exactly what it does.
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
    q: 'F8 just changes my brightness or music. What\'s wrong?',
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
    q: 'Is there anything it can\'t record?',
    a: 'Trackpad gestures like pinch, swiping between spaces and Mission Control aren\'t recorded. If you change your display arrangement after recording, clicks can land in the wrong place.',
  },
  {
    q: 'How do I uninstall it?',
    a: 'Quit RePlay from its menu bar icon, then drag it from Applications to the Trash. Your saved recordings are in Documents/RePlay if you want to delete those too.',
  },
]

export function FAQ() {
  return (
    <section id="faq" className="paper border-t border-grey-200 px-5 py-24 tab:px-8 tab:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 wide:grid-cols-[22rem_1fr] wide:gap-16">
        <div>
          <p className="eyebrow reveal text-primary-500">FAQ</p>
          <h2 className="headline reveal mt-4 text-[clamp(2.1rem,5vw,3.2rem)] text-grey-900" style={d(60)}>
            Questions friends asked first.
          </h2>
          <p className="reveal mt-4 leading-relaxed text-grey-500" style={d(120)}>
            Still stuck? Open an issue on{' '}
            <a href={`${GITHUB_URL}/issues`} className="font-medium text-primary-500 underline underline-offset-2">
              GitHub
            </a>
            .
          </p>
        </div>
        <div className="reveal" style={d(80)}>
          <Accordion defaultValue={["faq-0"]}>
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>
                  <p className="leading-relaxed text-grey-600">{f.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  )
}
