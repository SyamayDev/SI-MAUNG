/**
 * "Open the capture sheet" requests from outside React — a tapped reminder in the
 * Android app. The app may still be starting (signed-in shell not mounted yet), so a
 * request waits until the shell takes it.
 */
let pending = false;
const listeners = new Set();

export function requestCapture() {
  pending = true;
  listeners.forEach((l) => l());
}

/** Called by the signed-in shell; `take` runs for a waiting request and every later one. */
export function onCaptureRequest(take) {
  const run = () => {
    if (!pending) return;
    pending = false;
    take();
  };
  listeners.add(run);
  run();
  return () => listeners.delete(run);
}
