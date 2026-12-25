// Which of the two looks to start with: the saved choice, otherwise smooth on touch screens and max elsewhere.
let saved; try { saved = JSON.parse(localStorage.getItem('tidelight-v1') || '{}').look; } catch { /* private mode */ }
export const normal = matchMedia('(pointer: coarse)').matches ? 'smooth' : 'max';
export const LEAN = (saved === 'smooth' || saved === 'max' ? saved : normal) === 'smooth';      // models are shaped once, at load, so a switch rounds them off on the next visit
