<p align="center"><img src="docs/logo.png" width="160" alt="RePlay logo"></p>

# RePlay

**Record your mouse and keyboard on a Mac, then replay it as many times as you want.**

RePlay is a tiny menu bar app, like TinyTask for macOS. Press **F8** to record, do your thing,
press **F8** again to stop, then press **F9** to replay it, once, a set number of times, or on a
loop until you press **F10** or hit **Esc 3 times**.

<!-- Screenshot placeholder: add a picture of the menu and floating bar at docs/screenshot.png,
     then replace this comment with: ![RePlay](docs/screenshot.png) -->
> 📸 _Screenshot coming soon._

## Features

- **Menu bar app**: no Dock icon. The icon turns red while recording and changes to a play icon while playing.
- **Floating control bar**: Record, Play, Stop and Settings buttons plus a live status like
  `Recording · 0:12 · 48 actions`. It stays on top, never steals focus from the app you're
  using, and remembers where you dragged it.
- **Global hotkeys**: F8 / F9 / F10 work while any other app is in front.
- **Records** mouse moves, left and right clicks, double-clicks, drags, scrolling, and key
  presses with modifiers (⌘, ⇧, ⌥, ⌃).
- **Playback options**: loop until stopped, repeat 1/5/10/25/any number of times, speed
  0.5x to 10x, and a pause of 0, 1, 3 or 5 seconds between loops.
- **Stops instantly** with F10, or by pressing **Esc 3 times quickly** (works on any keyboard, no
  fn key needed), and lets go of any keys or mouse buttons that were still held down.
- **Save and open recordings** as `.json` files (default folder `~/Documents/RePlay`). The
  last recording is saved automatically and is still there after you quit.
- Works with **multiple displays and Retina screens**.
- Runs on **Apple Silicon and Intel** Macs with **macOS 13 Ventura or later**. Uses almost no CPU or memory when idle.

## Install (for friends)

1. Download **RePlay.zip** from the [Releases](../../releases) page and double-click it to unzip.
2. Drag **RePlay** into your **Applications** folder.
3. The first time, **right-click RePlay → Open**, then click **Open**.
   RePlay isn't from the App Store, so macOS asks you to confirm once.
   - **On macOS 15 Sequoia or later**, right-click → Open may only show "Move to Trash".
     If so, click **Done**, open **System Settings → Privacy & Security**, scroll down and click
     **Open Anyway** next to RePlay.
   - If macOS says the app is **"damaged"**, open Terminal and run
     `xattr -dr com.apple.quarantine /Applications/RePlay.app`, then open it again.
4. RePlay shows a window asking for two permissions. Click **Open Settings** next to each and
   switch RePlay on:
   - **Accessibility**: lets RePlay replay clicks and keys, and use the hotkeys.
   - **Input Monitoring**: lets RePlay record your mouse and keyboard.
5. If RePlay asks you to restart it, click **Restart RePlay**. Look for the ↻ icon in your menu bar.

macOS may also ask if RePlay can access your **Documents** folder. Click **Allow**: that's where recordings are saved.

## How to use

| Key | What it does |
| --- | --- |
| **F8** | Start recording. Press again to stop. |
| **F9** | Play the recording (if you're recording, it stops and plays). |
| **F10** | Stop recording or playback. |
| **Esc Esc Esc** | Emergency stop: press Esc 3 times within 1.5 seconds to stop recording or playback. |

> **On a MacBook, hold `fn`** while pressing F8 / F9 / F10. Without fn, the top row controls
> brightness, volume and media instead. If you'd rather not hold fn, turn on
> **System Settings → Keyboard → Keyboard Shortcuts → Function Keys → "Use F1, F2, etc. keys as standard function keys"**.

**Can't stop it?** Press **Esc three times fast**. It works even when the replay is moving your
mouse, and you don't need to hold fn. Esc still works normally in other apps, and when you stop a
recording this way the Esc presses are left out of it.

The hotkeys are global, so F8, F9 and F10 don't reach other apps while RePlay is running.
⌘, ⌃ or ⌥ + F8/F9/F10 still go to other apps.

Everything else is in the menu bar icon or the ⚙ button on the floating bar:
**Loop Until Stopped** (on by default), **Repeat Count**, **Speed**, **Pause Between Loops**,
**Open/Save Recording**, and **Show/Hide Floating Bar**.

### Quick test

1. Open TextEdit and click into a new document.
2. Press **F8**, type a sentence, click somewhere, and press **F8** again.
3. Press **F9**. Your typing and clicks replay. With **Loop Until Stopped** on, press **F10** (or Esc 3 times) to stop.

## Build from source

You need macOS 13+ and the **Xcode Command Line Tools** (full Xcode is not needed):

```bash
xcode-select --install
```

Then:

```bash
git clone https://github.com/aranluxman/RePlay.git
```

```bash
cd RePlay && ./build.sh
```

Install the app it made (replacing any older copy):

```bash
rm -rf /Applications/RePlay.app && ditto dist/RePlay.app /Applications/RePlay.app && open /Applications/RePlay.app
```

`build.sh` builds a universal (arm64 + x86_64) release binary, packages `dist/RePlay.app`
(with `LSUIElement` so there's no Dock icon), ad-hoc signs it with `codesign --force --deep -s -`,
and zips it to `dist/RePlay.zip`.

For quick testing during development you can also run `swift build` and `swift run`, but
macOS permissions work best with the real `RePlay.app` from `build.sh`.

Every push is also built by GitHub Actions on macOS (see `.github/workflows/build.yml`).
Pushing a tag like `v1.0.0` publishes `RePlay.zip` to Releases automatically.

### Project layout

| File | What it does |
| --- | --- |
| `App.swift` | App entry point and `AppController`, which connects everything |
| `MenuBarController.swift` | Menu bar icon and menu |
| `FloatingBar.swift` | Floating, draggable control bar |
| `Recorder.swift` | Records input with a listen-only `CGEventTap` |
| `Player.swift` | Replays events with `CGEvent` on a background thread |
| `HotkeyManager.swift` | Global F8 / F9 / F10 hotkeys and the triple-Esc stop |
| `RecordingStore.swift` | Saves and loads `.json` recordings |
| `Permissions.swift` | Accessibility and Input Monitoring checks and the setup window |
| `Models.swift` | Recording format, settings and helpers |
| `Resources/AppIcon.svg` | The app icon. `scripts/make_icns.py` turns a 1024px PNG of it into `AppIcon.icns` |

## Known limits

- **Replay is based on screen position, not on what's on screen.** If a page loads slower than
  when you recorded, or a window moves or resizes, clicks can miss. Add a pause, slow the speed
  down, or keep windows in the same place.
- **Permissions can stop working after an update.** RePlay is ad-hoc signed, so macOS treats each
  new build as a new app. If recording or hotkeys stop working, open **System Settings →
  Privacy & Security → Accessibility** (and **Input Monitoring**), select RePlay, click **–** to
  remove it, then add it again with **+** (or reopen RePlay and use its permissions window).
- **Password fields** turn on macOS "secure input", which blocks keyboard recording and the
  hotkeys (including triple-Esc) while that field is focused. Use the floating bar's buttons instead.
- Recordings save every key you type **in plain text**, so don't record passwords.
- Trackpad gestures (pinch, swipe between spaces, Mission Control) aren't recorded.
- If you change your display arrangement after recording, clicks can land in the wrong place.
  Points that end up off every screen are moved to the nearest display.

## License

[MIT](LICENSE)
