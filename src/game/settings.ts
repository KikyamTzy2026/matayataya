export const settings = {
  keys: new Set<string>(),
  sound: true,
  sens: 1,
  q: 2,
  mins: 3,
  target: '',
  score: 0,
  best: 0,
}

try {
  settings.best = Math.max(0, Number(localStorage.getItem('mataya-best')) || 0)
} catch {
  /* client-only */
}
