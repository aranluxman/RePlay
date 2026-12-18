import { DOWNLOAD_URL, GITHUB_URL, RELEASES_URL } from '../config'

/*
  Everything the chat knows, taken from the README and the FAQ.
  `keys` are the words and phrases people actually type; the matcher scores a
  question against them. Phrases (with a space) are worth more than single words.
*/

export type Entry = {
  id: string
  /** Short label used for suggestion chips */
  title: string
  keys: string[]
  answer: string
  link?: { label: string; href: string }
  /** ids to suggest as follow-ups */
  next?: string[]
}

export const KB: Entry[] = [
  {
    id: 'what',
    title: 'What is RePlay?',
    keys: ['what is', 'what does', 'replay', 'tinytask', 'macro', 'automation', 'about', 'explain', 'how does it work'],
    answer:
      'RePlay is a free, tiny menu bar app for Mac. Press F8 to record your mouse and keyboard, F8 again to stop, then F9 to replay it once, a set number of times, or on a loop. Think TinyTask, but for macOS.',
    next: ['download', 'hotkeys', 'loop'],
  },
  {
    id: 'download',
    title: 'How do I install it?',
    keys: ['download', 'install', 'get it', 'setup', 'set up', 'zip', 'applications', 'where get', 'how install'],
    answer:
      'Download RePlay.zip, double-click to unzip it, and drag RePlay into your Applications folder. Then double-click it. The first time, macOS asks you to confirm because the app is not notarized, and RePlay asks for two permissions.',
    link: { label: 'Download RePlay.zip', href: DOWNLOAD_URL },
    next: ['notopened', 'permissions', 'requirements'],
  },
  {
    id: 'notopened',
    title: '“RePlay” Not Opened?',
    keys: [
      'not opened', 'open', 'opening', 'cant open', "can't open", 'wont open', "won't open", 'blocked', 'gatekeeper', 'notarized', 'unidentified developer',
      'open anyway', 'warning', 'damaged', 'malware', 'move to trash', 'verify', 'safe', 'security', 'trust',
    ],
    answer:
      'Apple hasn’t notarized this version, so macOS can’t verify it. If you trust the official download and know it hasn’t been altered: click Done on the warning, open System Settings → Privacy & Security, scroll to Security and click Open Anyway next to RePlay, then confirm with your password or Touch ID. If macOS says the app is damaged or will harm your Mac, stop and check Apple’s guidance instead.',
    link: { label: 'See the full steps', href: '#first-open' },
    next: ['permissions', 'privacy'],
  },
  {
    id: 'permissions',
    title: 'Which permissions?',
    keys: ['permission', 'permissions', 'accessibility', 'input monitoring', 'allow', 'privacy settings', 'restart replay', 'documents folder', 'access'],
    answer:
      'RePlay needs two: Accessibility (to replay clicks and keys and run the hotkeys) and Input Monitoring (to record your mouse and keyboard). Click Open Settings next to each in RePlay’s window and switch it on. If it asks to restart, click Restart RePlay. If macOS asks about Documents, click Allow: that’s where recordings are saved.',
    next: ['update', 'privacy'],
  },
  {
    id: 'hotkeys',
    title: 'What are the keys?',
    keys: ['hotkey', 'hotkeys', 'shortcut', 'shortcuts', 'keys', 'f8', 'f9', 'f10', 'record', 'play', 'how use', 'how to use', 'start recording'],
    answer:
      'F8 starts recording; press it again to stop. F9 plays the recording (if you’re recording, it stops and plays). F10 stops recording or playback. Esc three times within 1.5 seconds is the emergency stop.',
    next: ['fn', 'stop', 'loop'],
  },
  {
    id: 'fn',
    title: 'F8 changes brightness',
    keys: ['fn', 'brightness', 'volume', 'music', 'function keys', 'macbook', 'touch bar', 'f keys', 'nothing happens', 'not working f8'],
    answer:
      'On a MacBook, hold fn while pressing F8, F9 or F10. To skip fn forever, turn on System Settings → Keyboard → Keyboard Shortcuts → Function Keys → “Use F1, F2, etc. keys as standard function keys”.',
    next: ['hotkeys'],
  },
  {
    id: 'stop',
    title: 'How do I stop it?',
    keys: ['stop', 'emergency', 'panic', 'esc', 'escape', 'runaway', 'out of control', 'cancel', 'halt', 'wild'],
    answer:
      'Press F10, or press Esc three times quickly (within 1.5 seconds). It stops instantly, even mid-replay, and lets go of any keys or mouse buttons that were still held down. The Esc presses aren’t added to your recording.',
    next: ['loop'],
  },
  {
    id: 'loop',
    title: 'Loop and speed options',
    keys: ['loop', 'repeat', 'times', 'forever', 'speed', 'faster', 'slower', 'pause', 'delay', 'interval', 'how many', 'infinite', '25'],
    answer:
      'You can loop until stopped, or repeat 1, 5, 10, 25 or any number of times. Speed goes from 0.5× to 10×, and you can pause 0, 1, 3 or 5 seconds between loops. Change it any time from the menu bar or the ⚙ button on the floating bar.',
    next: ['save', 'wrongspot'],
  },
  {
    id: 'save',
    title: 'Where are recordings saved?',
    keys: ['save', 'saved', 'file', 'files', 'json', 'open recording', 'documents', 'where', 'reuse', 'export recording', 'load'],
    answer:
      'Recordings are saved as .json files, by default in ~/Documents/RePlay. You can save and open them from the menu. Your last recording is saved automatically and is still there after you quit.',
    next: ['privacy'],
  },
  {
    id: 'privacy',
    title: 'Is it private?',
    keys: ['privacy', 'private', 'internet', 'network', 'data', 'send', 'upload', 'tracking', 'telemetry', 'spy', 'cloud', 'open source', 'source code'],
    answer:
      'Yes. RePlay has no networking code at all. Recordings stay on your Mac in Documents/RePlay and never leave it. The whole app is open source on GitHub, so anyone can check exactly what it does.',
    link: { label: 'View the code on GitHub', href: GITHUB_URL },
    next: ['passwords'],
  },
  {
    id: 'passwords',
    title: 'Can it record passwords?',
    keys: ['password', 'passwords', 'secure input', 'sensitive', 'credit card', 'login', 'sign in'],
    answer:
      'When you type into a password field, macOS turns on “secure input”, which blocks recording. Still, recordings store every key you type as plain text, so don’t record yourself typing passwords.',
  },
  {
    id: 'wrongspot',
    title: 'Clicks land in the wrong spot',
    keys: ['wrong spot', 'wrong place', 'miss', 'misses', 'missed', 'off', 'accurate', 'accuracy', 'window moved', 'slow page', 'position', 'coordinates'],
    answer:
      'RePlay replays to the same screen positions, not to buttons. If a window moved or a page loaded slower than when you recorded, clicks can miss. Keep windows in the same place, slow the speed down, or add a pause between loops.',
    next: ['loop', 'displays'],
  },
  {
    id: 'update',
    title: 'Stopped working after update',
    keys: ['update', 'updated', 'new version', 'stopped working', 'broke', 'broken', 'not recording', 'hotkeys stopped', 'doesnt work', "doesn't work", 'not working'],
    answer:
      'macOS treats each new version as a new app. Open System Settings → Privacy & Security → Accessibility (and Input Monitoring), select RePlay, click –, then add it again with +, or reopen RePlay and use its permissions window.',
    next: ['permissions'],
  },
  {
    id: 'limits',
    title: "What can't it record?",
    keys: ['cant record', "can't record", 'gesture', 'gestures', 'pinch', 'swipe', 'mission control', 'trackpad', 'spaces', 'limitations', 'limits'],
    answer:
      'Trackpad gestures like pinch, swiping between spaces and Mission Control aren’t recorded. If you change your display arrangement after recording, clicks can land in the wrong place.',
  },
  {
    id: 'displays',
    title: 'Multiple displays?',
    keys: ['display', 'displays', 'monitor', 'monitors', 'screen', 'screens', 'retina', 'external', 'second screen'],
    answer: 'Yes, RePlay works with multiple displays and Retina screens. Just keep the same display arrangement between recording and replaying.',
  },
  {
    id: 'requirements',
    title: 'Will it run on my Mac?',
    keys: ['requirements', 'compatible', 'version', 'macos', 'ventura', 'sonoma', 'sequoia', 'apple silicon', 'intel', 'm1', 'm2', 'm3', 'm4', 'old mac', 'cpu', 'memory', 'ram'],
    answer:
      'RePlay runs on Apple Silicon (M1–M4) and Intel Macs with macOS 13 Ventura or later. One download works on all of them, and it uses almost no CPU or memory when idle.',
    link: { label: 'All versions', href: RELEASES_URL },
  },
  {
    id: 'cost',
    title: 'Is it free?',
    keys: ['free', 'cost', 'price', 'pay', 'paid', 'subscription', 'license', 'mit', 'ads', 'account', 'sign up'],
    answer: 'Completely free and open source under the MIT license. No account, no ads, nothing to sign up for.',
  },
  {
    id: 'platforms',
    title: 'Windows or iPhone?',
    keys: ['windows', 'pc', 'linux', 'iphone', 'ipad', 'ios', 'android', 'chromebook'],
    answer: 'RePlay is Mac-only for now: it’s built on macOS APIs. There’s no Windows, Linux or iOS version.',
  },
  {
    id: 'games',
    title: 'Can I use it in games?',
    keys: ['game', 'games', 'gaming', 'roblox', 'minecraft', 'clicker', 'idle', 'farm', 'grind', 'ban', 'cheat'],
    answer:
      'It works great for single-player idle and clicker games. Check the rules first though: many online games ban macros, and you could lose your account.',
  },
  {
    id: 'uninstall',
    title: 'How do I uninstall?',
    keys: ['uninstall', 'remove', 'delete', 'get rid', 'trash'],
    answer:
      'Quit RePlay from its menu bar icon, then drag it from Applications to the Trash. Your saved recordings are in Documents/RePlay if you want to delete those too.',
  },
  {
    id: 'bar',
    title: 'The floating bar',
    keys: ['floating bar', 'control bar', 'bar', 'menu bar', 'icon', 'dock', 'where is it', 'cant find', "can't find", 'hidden'],
    answer:
      'RePlay lives in your menu bar (look for ↻, it turns red while recording) and has no Dock icon. There’s also a small floating bar with Record, Play, Stop and Settings that stays on top without stealing focus and remembers where you dragged it.',
  },
  {
    id: 'contact',
    title: 'Report a bug',
    keys: ['bug', 'issue', 'contact', 'help', 'support', 'report', 'feature request', 'feedback', 'who made', 'developer', 'author'],
    answer: 'RePlay is made by Intelligent Automations. For bugs, questions or ideas, open an issue on GitHub.',
    link: { label: 'Open an issue', href: `${GITHUB_URL}/issues` },
  },
]

export const GREETING =
  'Hi! I’m the RePlay helper. Ask me anything about installing, recording, looping or privacy, or tap a question below.'

export const STARTERS = ['what', 'download', 'notopened', 'hotkeys', 'privacy']
