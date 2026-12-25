// The opening screen: a moving peek into both worlds. It needs neither the 3D engine nor the game, so it shows at once;
// the picked world loads behind its own picture, and the film begins when the first frame is ready.
import * as audio from './audio.js';
const params = new URLSearchParams(location.search), home = document.getElementById('home'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let gone = false;
let save = {}; try { save = JSON.parse(localStorage.getItem('tidelight-v1') || '{}'); } catch { /* private mode */ }
const pick = async (world) => {
  if (gone) return; gone = true; globalThis.tideWorld = world; audio.setMuted(!!save.muted); audio.start(world); home.dataset.pick = world;
  try { const [game] = await Promise.all([import('./main.js'), new Promise((r) => setTimeout(r, params.has('test') ? 0 : 1100))]); await game.enter(); }
  catch (e) { console.error(e); home.dataset.pick = ''; gone = false; if (!home.classList.contains('retry')) { home.classList.add('retry'); } else location.reload(); return; }
  home.classList.add('gone'); setTimeout(() => { home.remove(); }, 800);
};
for (const b of home.querySelectorAll('.world')) {
  const best = (b.dataset.world === 'kingdom' ? save.kingdom : save)?.best; if (best) b.querySelector('.best').textContent = `שיא טהור ${best.toLocaleString('he')}`;
  const v = b.querySelector('video'); if (calm) { v.removeAttribute('autoplay'); v.pause(); } else v.play().catch(() => {});      // a phone saving battery keeps the still picture
  b.addEventListener('click', () => pick(b.dataset.world)); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !gone) home.dataset.lean = b.dataset.world; }); b.addEventListener('pointerleave', () => { if (!gone) home.dataset.lean = ''; });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !gone && !calm) for (const v of home.querySelectorAll('video')) v.play().catch(() => {}); });
if (params.has('world') && (params.has('test') || params.has('bot'))) pick(params.get('world'));
