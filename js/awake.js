// The clock answers are timed with: it stands still while the app is out of sight, so a phone call in the middle of a question is not a slow answer.
let from = performance.now(), sum = 0, on = !document.hidden;
document.addEventListener('visibilitychange', () => { const now = performance.now(); if (on) sum += now - from; from = now; on = !document.hidden; });
export const awake = () => sum + (on ? performance.now() - from : 0);
