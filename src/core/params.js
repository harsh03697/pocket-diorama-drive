const q = new URLSearchParams(location.search);
export const params = {
  t: q.has('t') ? Number(q.get('t')) || 0 : null,
  cam: q.get('cam'),
  hud: q.get('hud') !== '0',
  low: q.get('q') === 'low',
  webgl: q.has('webgl'),
  still: q.has('still'),
};
