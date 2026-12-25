// The numbers and names of the valley: three roads, many archer towers and long marching columns.
export const WAYS = [
  { from: 1, pts: [[0.5, 33], [0.2, 25], [-0.9, 18.5], [0.4, 14], [1.3, 10], [-0.5, 6.8], [0, 3.7]] },
  { from: 3, pts: [[-32, -5], [-22, -2.4], [-14, -0.5], [-8, -1.6], [-3.6, 0]] },
  { from: 5, pts: [[32, -8], [22, -5.2], [14, -3], [8, -2.4], [3.6, 0]] },
];
export const HOME = { core: 4.2, start: [1.6, 6.8], idle: 7, hp: 30, mend: 9, coins: 30, pace: 8.4, reach: 6.2, arrow: [6, 0.9], trample: 5 };
export const KINDS = {
  tower: { act: 'volley', name: 'מגדל חצים', text: 'קשתים שיורים בכמה חיילים יחד', cost: [15, 30, 55], range: [6.6, 7.3, 8], power: [7, 12, 20], arrows: [2, 3, 4], every: 1.05, high: 3 },
  ballista: { act: 'pierce', name: 'בליסטרה', text: 'חץ ענק שעובר דרך כל הטור', cost: [30, 55, 95], range: [8.5, 9.5, 10.5], power: [26, 48, 88], every: 2.5, high: 1.6 },
  catapult: { act: 'lob', name: 'קטפולטה', text: 'אבן כבדה שמרסקת קבוצה. לא מגיעה קרוב', cost: [35, 60, 105], range: [9.5, 10.5, 11.5], least: 3, power: [30, 56, 100], wide: [1.9, 2.2, 2.5], every: 3.6, high: 2 },
  warhorn: { act: 'horn', name: 'קרן מלחמה', text: 'מבהילה חיילים אחורה ומאטה אותם', cost: [25, 45, 80], range: [5.5, 6.4, 7.2], power: [1.8, 2.5, 3.2], every: 3.4 },
  mill: { act: 'mint', name: 'טחנת קמח', text: 'מוכרת קמח ומביאה מטבעות כל הזמן', cost: [25, 50, 90], range: [0, 0, 0], power: [1, 2, 4], every: 2.4 },
};
export const SITES = [
  ['tower', 4.2, 7.6, 1], ['tower', -3.9, 8.2, 1], ['mill', -7.4, 5, 1], ['tower', 4.7, 10.3, 2], ['tower', -3.4, 11, 2], ['ballista', 0.2, -5.6, 7], ['warhorn', -6.6, 10.6, 3],
  ['tower', -7.4, 1.6, 3], ['tower', -9.6, -4.4, 3], ['tower', -12.6, 2.6, 4], ['ballista', -5.8, -4.6, 4], ['catapult', 7.4, 8.8, 4],
  ['tower', 7.6, 0.8, 5], ['tower', 9.6, -5.8, 5], ['tower', 13, 0.2, 6], ['ballista', 5.6, -5.4, 6], ['mill', 7.4, 4.6, 3],
  ['catapult', -10.6, 6.6, 6], ['warhorn', 11.6, 3.4, 7], ['tower', 2, 17, 5], ['tower', -4.2, 16.6, 6], ['tower', -13.6, -4, 7], ['tower', 13.6, -6.6, 8],
];
export const FOES = {
  pike: { hp: 13, speed: 1.55, harm: 1, amber: 1, r: 0.4 },
  rider: { hp: 26, speed: 3.3, harm: 2, amber: 2, r: 0.7 },
  shield: { hp: 80, speed: 1.15, harm: 3, amber: 4, r: 0.65, armour: 0.4, heavy: 0.5, size: 'mid' },       // arrows mostly bounce off; stones, bolts and the volley do not
  torch: { hp: 60, speed: 1.6, harm: 2, amber: 5, r: 0.5, douses: true },                                  // stops beside a building and smokes it out
  captain: { hp: 110, speed: 1.35, harm: 3, amber: 8, r: 0.55, leads: true, heavy: 0.6 },                  // everyone near him marches faster
  ram: { hp: 330, speed: 0.8, harm: 8, amber: 14, r: 1.1, heavy: 0.25, size: 'mid' },
  warlord: { hp: 760, speed: 0.6, harm: 15, amber: 45, r: 1.6, heavy: 0.1, size: 'big', calls: 'pike' },    // keeps calling fresh soldiers to his side
};
export const EVENTS = {
  fog: { name: 'ערפל בוקר', text: 'כולם רואים פחות רחוק, והמטבעות שוות יותר' },
  surge: { name: 'תופי מלחמה', text: 'החיילים מהירים יותר, אבל שבירים' },
  rain: { name: 'שיירת סוחרים', text: 'מטבעות מתפזרות בשדות, רחוק מהדרך' },
  storm: { name: 'אבני מצור', text: 'סלעים נופלים בעיגולים. גם על האויב' },
};
export const DEBUT = {
  2: ['פרשים', 'מהירים מאוד. המגדלים הקרובים לטירה יעצרו אותם'],
  4: ['נושאי המגן', 'חצים ניתזים מהם. בליסטרה, קטפולטה או מטח שוברים אותם'],
  6: ['נושא הלפיד', 'מעשן מגדל עד שמגרשים אותו. דהרו אליו'],
  7: ['הקצין', 'מי שלידו צועד מהר יותר. הפילו אותו קודם'],
  8: ['איל הניגוח', 'איטי ועקשן, והשער לא יעמוד בו. רכזו בו אש'],
};
export const PERKS = {
  power: { name: 'חץ ברזל', text: 'חצי הרוכב פוגעים חזק יותר ב-35%', max: 5 },
  haste: { name: 'יד מהירה', text: 'הרוכב יורה מהר יותר ב-25%', max: 5 },
  multi: { name: 'חץ נוסף', text: 'עוד חץ בכל ירייה, למטרה נוספת', max: 3 },
  drill: { name: 'קשתים מאומנים', text: 'כל המגדלים, הבליסטרות והקטפולטות חזקים ב-20%', max: 5 },
  blast: { name: 'חץ בוער', text: 'כל חץ פוגע גם במי שעומד ליד', max: 3 },
  crit: { name: 'עין נץ', text: 'סיכוי של 15% לפגיעה משולשת', max: 4 },
  reach: { name: 'קשת ארוכה', text: 'טווח הירי גדל', max: 3 },
  swift: { name: 'פרסות קלות', text: 'הסוס דוהר מהר יותר ב-12%', max: 3 },
  magnet: { name: 'כיס גדול', text: 'אוספים מטבעות ממרחק גדול יותר', max: 3 },
  spark: { name: 'מטח מהיר', text: 'מטח הטירה נטען מהר יותר ב-20%', max: 3 },
  mend: { name: 'תיקון החומה', text: 'הטירה מקבלת מיד 9 נקודות חיים', max: 99 },
};
export const waveConfig = (n) => {
  const list = [], add = (kind, count, start, gap, lane) => { for (let i = 0; i < count; i++) list.push({ kind, t: start + i * gap, ...(lane === undefined ? {} : { lane, side: 0 }) }); };
  const column = (lane, rows, start) => { for (let i = 0; i < rows; i++) for (const side of [-0.8, 0, 0.8]) list.push({ kind: 'pike', t: start + i * 0.62 + (side ? 0.02 : 0), lane, side }); };      // three abreast, rank after rank
  column(0, Math.min(16, 3 + Math.round(n * 1.25)), 0); if (n >= 3) column(1, Math.min(13, n + 1), 5); if (n >= 5) column(2, Math.min(12, n), 9); if (n >= 8) column(0, n - 3, 20);
  if (n >= 2) add('rider', Math.ceil(n * 1.3), 7, Math.max(0.45, 1.1 - n * 0.05));
  if (n >= 4) for (let i = 0; i < n - 2; i++) list.push({ kind: 'shield', t: 3 + (i / 2 | 0) * 5, lane: i / 2 | 0, side: i % 2 ? 0.6 : -0.6 });
  if (n >= 6) add('torch', Math.ceil((n - 4) / 2), 8, 5); if (n >= 7) add('captain', Math.ceil((n - 5) / 2), 2.2, 6); if (n >= 8) add('ram', n - 7, 12, 9);
  if (n % 5 === 0) add('warlord', n > 10 ? 2 : 1, 13, 8, 0);
  return { list: list.sort((a, b) => a.t - b.t), hp: 1.19 ** (n - 1) };
};
