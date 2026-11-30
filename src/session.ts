// Flags that last until the window closes. sessionStorage throws in some private-browsing modes;
// then a flag simply reads as not set.

export function sessionFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

export function setSessionFlag(key: string) {
  try {
    sessionStorage.setItem(key, '1')
  } catch {
    // Not saved: whatever it guards (the cover screen) shows again next time.
  }
}
