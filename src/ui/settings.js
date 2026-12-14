// Player preferences, kept in localStorage when the browser allows it.
const KEY = 'pocket-diorama-drive';
const CHOICES = { quality: ['high', 'low'], time: ['cycle', 'morning', 'midday', 'golden', 'night'], dayLength: ['short', 'normal', 'long'], camera: ['follow', 'chase', 'driver', 'high', 'iso', 'top', 'orbit'] };
const DEFAULTS = { quality: 'high', volume: 0.8, time: 'cycle', dayLength: 'normal', camera: 'follow', fps: false, help: true };

export function loadSettings() {
  const s = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k in DEFAULTS) if (typeof saved[k] === typeof DEFAULTS[k] && (!CHOICES[k] || CHOICES[k].includes(saved[k]))) s[k] = saved[k];
  } catch { /* private windows and file:// can refuse storage */ }
  return s;
}
export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* keep playing without it */ }
}
export const HOURS = { morning: 8, midday: 12.5, golden: 17.6, night: 22 };
