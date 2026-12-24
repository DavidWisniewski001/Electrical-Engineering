// What happens when, shared by the pictures on screen (film.js) and the sound (make.mjs).
const PLAN = (() => {
  const mix = (a, b, x) => a + (b - a) * x, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, ramp = (t, a, b) => ease((t - a) / (b - a));
  const ODD = [1, 3, 5, 7, 9, 11, 13, 15], amp = (k) => 4 / (k * Math.PI) * (k % 4 === 1 ? 1 : -1); // square wave from -1 to 1
  // Feed video: when each harmonic joins, then the filter's cutoff in multiples of the first harmonic
  const JOIN = [0, 3, 4.6, 6, 6.7, 7.3, 7.8, 8.3], feed = { len: 20, filt: 10.6, end: 16.4 };
  const weight = (i, t) => (i ? ramp(t, JOIN[i], JOIN[i] + .45) : 1), cutoff = (t) => t < feed.filt ? 1e6 : 40 * Math.pow(.8 / 40, ramp(t, feed.filt + .5, feed.filt + 4.2));
  const gain = (k, fc) => 1 / Math.hypot(1, k / fc), lag = (k, fc) => Math.atan(k / fc);
  // Reel scenes: [start, end]
  const reel = { crank: [0, 6.2], bench: [6.2, 13.4], sample: [13.4, 19.8], stack: [19.8, 25.4], end: [25.4, 29.4], len: 29.4 };
  return { mix, ease, ramp, ODD, amp, JOIN, feed, weight, cutoff, gain, lag, reel };
})();
if (typeof module !== "undefined") module.exports = PLAN;
