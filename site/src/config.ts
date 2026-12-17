// One place to change links. "latest/download" always points at the newest release's zip,
// so this never needs editing when you ship a new version.
export const GITHUB_URL = 'https://github.com/aranluxman/RePlay'
export const DOWNLOAD_URL = `${GITHUB_URL}/releases/latest/download/RePlay.zip`
export const RELEASES_URL = `${GITHUB_URL}/releases`
export const QUARANTINE_FIX = 'xattr -dr com.apple.quarantine /Applications/RePlay.app'
