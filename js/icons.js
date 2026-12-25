// Small drawn icons, as SVG path markup shared by the page and the labels in the world.
import { VALLEY } from './pick.js';
const G = '#ffb92e', D = '#0b2635';
export const ICONS = {
  gem: `<path d="M6 3h12l5 7-11 12L1 10z" fill="#ff9d12"/><path d="M6 3h12l5 7H1z" fill="#ffe08a"/><path d="M8 10h8l-4 12z" fill="#ffc64d"/>`,
  light: `<path d="M9 9h6l2 13H7z" fill="#fff0d8"/><path d="M8.300 13h7.400l.6 4H7.700z" fill="#f0573f"/><path d="M8.500 4h7v5h-7z" fill="${G}"/><path d="M12 .5 16.500 4h-9z" fill="#f0573f"/><path d="M8 6.500 0 3v7zM16 6.500 24 3v7z" fill="#ffe08a" opacity=".7"/>`,
  lens: `<circle cx="12" cy="10" r="8" fill="#9ff0ee" stroke="${G}" stroke-width="3"/><path d="M8 9a5 5 0 0 1 5-4" stroke="#fff" stroke-width="2" fill="none"/><path d="M10 19h4l2 4H8z" fill="#a8693f"/>`,
  bow: `<path d="M5 3c10 2 14 8 16 16" stroke="#f0573f" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M5 3l16 16" stroke="#f6e7c8" stroke-width="1.500"/><path d="M6 20 17 8" stroke="#a8693f" stroke-width="3"/><path d="M20 4l-1.500 7L13 6z" fill="${G}"/>`,
  bell: `<path d="M12 2c5 0 6 4 6 9 0 3 3 5 3 7H3c0-2 3-4 3-7 0-5 1-9 6-9z" fill="${G}"/><circle cx="12" cy="20.500" r="2.500" fill="#a8590a"/><path d="M9 6c-1 2-1 4-1 6" stroke="#fff3c4" stroke-width="2" fill="none"/>`,
  horn: `<path d="M2 10h5l12-7v18L7 15H2z" fill="#f0573f"/><path d="M19 3c4 4 4 14 0 18z" fill="${G}"/><path d="M4 15h4l1 6H5z" fill="#2f8d92"/>`,
  kiln: `<path d="M2 21C2 9 7 5 12 5s10 4 10 16z" fill="#d0664a"/><path d="M7 21c0-6 2-9 5-9s5 3 5 9z" fill="#ffd45c"/><path d="M12 14c3 3 2 7 0 7s-3-3 0-7z" fill="#ff7a1c"/><path d="M14 1h4v6h-4z" fill="#a34831"/>`,
  power: `<path d="M3 21 15 9" stroke="#c98a4e" stroke-width="3.500"/><path d="m12 5 10-3-3 10z" fill="${G}"/><path d="m2 17 3 1 1 4-4-1z" fill="#f0573f"/>`,
  haste: `<path d="M13 1 4 14h6l-2 9L20 9h-7z" fill="${G}"/>`,
  multi: `<path d="M3 20 9 6M12 20V6M21 20 15 6" stroke="#c98a4e" stroke-width="2.500"/><path d="m10 1 2 7-6-1zM12 0l3 7H9zM14 1l4 6-6 1z" fill="${G}"/>`,
  blast: `<path d="m12 0 3 7 8-3-4 7 5 5-8 1-1 7-5-6-7 4 2-8-5-5 8-1z" fill="#ff7a1c"/><circle cx="12" cy="12" r="4.500" fill="#ffe08a"/>`,
  crit: `<circle cx="12" cy="12" r="10" fill="#fff"/><circle cx="12" cy="12" r="7" fill="#f0573f"/><circle cx="12" cy="12" r="3.500" fill="#fff"/><circle cx="12" cy="12" r="1.500" fill="${D}"/>`,
  reach: `<path d="M9 4h6v3H9zM7 7h10v11H7z" fill="${G}"/><path d="M6 18h12v3H6z" fill="#a8590a"/><path d="M3 9 0 8M3 13H0M21 9l3-1M21 13h3" stroke="#ffe08a" stroke-width="2"/>`,
  swift: `<path d="M8 2h7v11l7 3v5H8z" fill="#2f8d92"/><path d="M8 18h14v3H8z" fill="${G}"/><path d="M5 6H0M5 11H1M5 16H0" stroke="#ffe08a" stroke-width="2"/>`,
  magnet: `<path d="M3 3h6v9a3 3 0 0 0 6 0V3h6v9a9 9 0 0 1-18 0z" fill="#f0573f"/><path d="M3 3h6v4H3zM15 3h6v4h-6z" fill="#fff"/>`,
  spark: `<circle cx="12" cy="12" r="5" fill="#ffe08a"/><path d="M12 0v5M12 19v5M0 12h5M19 12h5M3.500 3.500l3.500 3.500M17 17l3.500 3.500M3.500 20.500 7 17M17 7l3.500-3.500" stroke="${G}" stroke-width="2.500"/>`,
  mend: `<path d="M12 22C2 15 1 10 1 7a5.500 5.500 0 0 1 11-1 5.500 5.500 0 0 1 11 1c0 3-1 8-11 15z" fill="#f0573f"/><path d="M12 8v8M8 12h8" stroke="#fff" stroke-width="3"/>`,
  fog: `<path d="M2 8h15M6 13h16M3 18h13" stroke="#dcebf2" stroke-width="3.500" stroke-linecap="round"/><circle cx="19" cy="6" r="3" fill="${G}"/>`,
  surge: `<path d="M1 15c4 0 4-5 8-5s4 5 8 5 3-2 6-3v9H1z" fill="#3d9be0"/><path d="M4 8c3-5 9-6 12-1l3-1-2 6-6-2 3-1c-2-3-6-3-8 0z" fill="#dff6ff"/>`,
  rain: `<path d="M4 2h5l2 3-4 5-5-5zM15 8h5l2 3-4 5-5-5zM5 14h4l2 3-4 5-4-5z" fill="${G}"/><path d="M4 2h5l2 3H2zM15 8h5l2 3h-9zM5 14h4l2 3H3z" fill="#ffe08a"/>`,
  storm: `<path d="M5 13a5 5 0 0 1 1-9 6 6 0 0 1 11 1 4 4 0 0 1 1 8z" fill="#9db8d8"/><path d="m13 9-6 8h4l-2 7 8-10h-4l3-5z" fill="#ffd84a"/>`,
  sound: `<path d="M3 9v6h4l6 5V4L7 9z" fill="#fff"/><path d="M16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14" stroke="#fff" stroke-width="2" fill="none" class="waves"/>`,
  pause: `<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="#fff"/>`,
};
const COIN = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c47a08"/><circle cx="${x}" cy="${y - r * 0.1}" r="${r * 0.88}" fill="#ffc83d"/><circle cx="${x}" cy="${y - r * 0.1}" r="${r * 0.6}" fill="none" stroke="#fff0b8" stroke-width="${r * 0.16}"/>`;
if (VALLEY) Object.assign(ICONS, {
  gem: COIN(12, 12, 11),
  light: `<path d="M3 8h4v3h2V8h6v3h2V8h4v14H3z" fill="#e8cf9c"/><path d="M9 22v-5a3 3 0 0 1 6 0v5z" fill="#6b3f22"/><path d="M2 8l3-6 3 6zM16 8l3-6 3 6z" fill="#2ea39a"/><path d="M12 8V1l5 2-5 2z" fill="#f0573f"/>`,
  tower: `<path d="M7 10h10l1 13H6z" fill="#e8cf9c"/><path d="M5 5h3v2h2V5h4v2h2V5h3v6H5z" fill="#a06a3c"/><path d="M12 13v6" stroke="#6b3f22" stroke-width="2.500"/><path d="M14 1c4 0 7 3 8 7" stroke="#f0573f" stroke-width="2" fill="none"/><path d="M12 8l8-6" stroke="${G}" stroke-width="2"/>`,
  ballista: `<path d="M2 9C6 3 18 3 22 9" stroke="#f0573f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M2 9l10 9L22 9" stroke="#f6e7c8" stroke-width="1.300" fill="none"/><path d="M12 5v18" stroke="#a06a3c" stroke-width="4"/><path d="M12 0l4 6H8z" fill="#c9d3e0"/>`,
  catapult: `<circle cx="6" cy="19.500" r="3.500" fill="#a06a3c"/><circle cx="18" cy="19.500" r="3.500" fill="#a06a3c"/><path d="M3 16h18" stroke="#6b3f22" stroke-width="3"/><path d="M15 16 6 6" stroke="#c98a4e" stroke-width="3"/><circle cx="6" cy="5" r="4" fill="#b9b1a4"/><path d="M14 16l3-8" stroke="#c98a4e" stroke-width="2.500"/>`,
  warhorn: `<path d="M22 3c0 12-8 18-18 18l-2-3c8 0 12-5 12-13z" fill="#f3e8d0"/><path d="M22 3c1 3-5 5-8 2 1-3 6-4 8-2z" fill="#a8590a"/><path d="M9 16l3 4M15 11l4 3" stroke="${G}" stroke-width="2.500"/>`,
  mill: `<path d="M8 10h8l2 13H6z" fill="#f0dcb0"/><path d="M7 10c1-4 9-4 10 0z" fill="#d9743c"/><path d="M12 9 5 2M12 9l7-7M12 9l-7 7M12 9l7 7" stroke="#fff6e0" stroke-width="3.500"/><circle cx="12" cy="9" r="2.200" fill="${G}"/>`,
  drill: `<path d="M12 1l9 3v8c0 6-4 9-9 11-5-2-9-5-9-11V4z" fill="#2ea39a"/><path d="M12 5v13M8 9l4-4 4 4M8 14l4-4 4 4" stroke="#fff0b8" stroke-width="2.200" fill="none"/>`,
  surge: `<path d="M3 9v9c0 3 18 3 18 0V9z" fill="#c23c2c"/><ellipse cx="12" cy="9" rx="9" ry="3.500" fill="#f6e7c8"/><path d="M4 12l4 7 4-7 4 7 4-7" stroke="${G}" stroke-width="1.500" fill="none"/><path d="M5 1l6 7M19 1l-6 7" stroke="#a06a3c" stroke-width="2.200"/>`,
  rain: COIN(7, 7, 5.5) + COIN(17, 11, 5.5) + COIN(8, 18, 5.5),
  storm: `<path d="M8 9l6-2 6 4 1 7-6 5-8-2-3-7z" fill="#b9b1a4"/><path d="M8 9l6-2 6 4-7 2z" fill="#e0d9cc"/><path d="M2 1l4 5M8 0l3 5M1 8l3 2" stroke="#f0573f" stroke-width="2"/>`,
  spark: `<path d="M4 1v13M12 1v13M20 1v13" stroke="${G}" stroke-width="2.500"/><path d="M1 12l3 8 3-8zM9 14l3 9 3-9zM17 12l3 8 3-8z" fill="#f0573f"/>`,
  reach: `<path d="M6 2c10 3 13 13 12 20" stroke="#a06a3c" stroke-width="3" fill="none"/><path d="M6 2l12 20" stroke="#f6e7c8" stroke-width="1.300"/><path d="M4 19 17 9" stroke="#c98a4e" stroke-width="2.500"/><path d="M21 5l-2 8-5-5z" fill="${G}"/>`,
  swift: `<path d="M5 3v9a7 7 0 0 0 14 0V3h-4v9a3 3 0 0 1-6 0V3z" fill="#c9d3e0"/><path d="M7 5v2M7 10v2M17 5v2M17 10v2" stroke="#3b4250" stroke-width="1.800"/>`,
  magnet: `<path d="M8 6h8l4 9c1 5-2 8-8 8s-9-3-8-8z" fill="#a8693f"/><path d="M8 6 6 1h12l-2 5z" fill="#c98a4e"/><path d="M7 6h10" stroke="${G}" stroke-width="2.500"/>` + COIN(12, 15, 4),
});
export const svg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48">${ICONS[k]}</svg>`;
export const image = (k) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(svg(k))}`; return i; };
