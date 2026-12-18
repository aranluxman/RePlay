import { useEffect, useRef } from 'react'
import { DOWNLOAD_URL, RELEASES_URL } from '../config'

/** Keep the download prompt and the install guide in sync. */
export function FirstOpenSteps() {
  return (
    <div className="space-y-4 leading-relaxed">
      <p>
        Your Mac can’t verify RePlay because Apple hasn’t notarized it. Only continue if you trust the{' '}
        <a href={RELEASES_URL} className="underline underline-offset-4">official download</a> and know your copy hasn’t been altered.
      </p>
      <ol className="list-decimal space-y-2.5 pl-5 marker:font-semibold [&_li]:pl-1">
        <li>Click <strong>Done</strong> on the warning.</li>
        <li>Go to <strong>Apple menu → System Settings → Privacy &amp; Security</strong>.</li>
        <li>Scroll to <strong>Security</strong>. Click <strong>Open Anyway</strong> next to RePlay. Some Macs show <strong>Open</strong> first.</li>
        <li>Confirm with your password or Touch ID, then click <strong>Open</strong> if asked.</li>
      </ol>
      <p className="text-sm">
        <strong>Missing the button?</strong> Try opening RePlay again. The option lasts about an hour.{' '}
        <a className="underline underline-offset-4" href="https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unknown-developer-mh40616/mac">Apple’s guide</a>
      </p>
    </div>
  )
}

export function DownloadGuide() {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    // Leave the original download links and the browser’s normal download behavior intact.
    const onDownload = (event: MouseEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element && event.target.closest('a')
      if (link && link.href === DOWNLOAD_URL) dialog.current?.showModal()
    }
    document.addEventListener('click', onDownload)
    return () => document.removeEventListener('click', onDownload)
  }, [])

  return (
    <>
      <p className="mt-5 text-[0.95rem] text-mist-200">
        Mac won’t open RePlay?{' '}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
          className="cursor-pointer py-1 font-semibold text-coral underline underline-offset-4 hover:text-mist-50"
        >
          See the steps
        </button>
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="download-guide-title"
        className="chat-panel m-auto max-h-[90dvh] w-[min(34rem,92vw)] overscroll-contain rounded-[28px] border border-white/15 bg-[linear-gradient(180deg,rgba(28,34,62,.82),rgba(12,16,32,.86))] p-5 text-left text-mist-200 shadow-[inset_0_1px_0_rgba(255,255,255,.14),0_40px_120px_-20px_rgba(0,0,0,.8)] backdrop-blur-2xl backdrop-saturate-150 backdrop:bg-black/55 backdrop:backdrop-blur-md tab:p-8 [&_a]:text-coral [&_li]:marker:text-coral [&_strong]:text-mist-50"
      >
        <div className="flex items-center gap-3">
          <img src="/app-icon-256.png" alt="" className="size-10 rounded-xl" />
          <h2 id="download-guide-title" className="flex-1 text-xl font-semibold tracking-tight text-mist-50 tab:text-2xl">
            Opening RePlay
          </h2>
          <button
            type="button"
            aria-label="Close installation guide"
            onClick={() => dialog.current?.close()}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
              <path d="M4 4l10 10M14 4 4 14" />
            </svg>
          </button>
        </div>
        <p className="mt-5 leading-relaxed">
          Unzip <strong>RePlay.zip</strong>, drag RePlay into <strong>Applications</strong> and double-click the app.
        </p>
        <h3 className="mt-5 mb-2 border-t border-white/15 pt-5 text-lg font-semibold text-mist-50">
          If you see “RePlay” Not Opened
        </h3>
        <FirstOpenSteps />
        <a href="#install" onClick={() => dialog.current?.close()} className="mt-6 inline-block font-semibold underline underline-offset-4">
          View the full installation guide
        </a>
      </dialog>
    </>
  )
}
