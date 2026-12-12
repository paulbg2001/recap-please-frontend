/** Haptic tick on Android; iOS browsers ignore vibrate(). */
export function buzz(pattern: VibratePattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // not supported
  }
}
