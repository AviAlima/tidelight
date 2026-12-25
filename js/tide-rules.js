// The numbers and names of the island: where creatures walk, what can be built and who comes each night.
export const WAYS = [
  { from: 1, pts: [[3, 28], [-0.8, 20.5], [2.6, 13.8], [-0.4, 8], [0, 2.9]] },
  { from: 3, pts: [[-28, -6], [-20, -3], [-13, -7], [-7, -4], [-2.7, -1]] },
  { from: 6, pts: [[28, -4], [20, -6], [13.5, -2.4], [8, -3.6], [2.7, -1]] },
];
export const HOME = { core: 2.5, start: [2.5, 5], idle: 5.5, hp: 20, mend: 6, coins: 20, pace: 7.6, reach: 5.6, arrow: [7, 1.1] };
export const KINDS = {
  lens: { act: 'beam', name: 'עדשה', text: 'קרן רצופה על יצור אחד. טובה נגד חזקים', cost: [15, 35, 70], range: [6.5, 7.5, 8.5], power: [11, 23, 44] },
  bell: { act: 'ring', name: 'פעמון', text: 'פוגע בכל מי שסביבו, גם מתחת לחול', cost: [20, 45, 90], range: [4.6, 5.2, 6], power: [13, 27, 52], every: 1.6 },
  horn: { act: 'horn', name: 'צופר ערפל', text: 'הודף יצורים אחורה ומאט אותם', cost: [20, 40, 75], range: [5.5, 6.5, 7.5], power: [2, 2.8, 3.6], every: 3.2 },
  bow: { act: 'shoot', name: 'מגדל חצים', text: 'יורה מהר במי שהכי קרוב למגדלור', cost: [15, 30, 60], range: [6.5, 7.3, 8.2], power: [9, 18, 34], every: 0.85 },
  kiln: { act: 'mint', name: 'כבשן ענבר', text: 'מייצר ענבר ביום ובלילה', cost: [25, 50, 90], range: [0, 0, 0], power: [1, 2, 4], every: 2.6 },
};
export const SITES = [
  ['lens', 4.6, 8.8, 1], ['bell', -1.4, 13.2, 1], ['kiln', -6, 4.6, 1], ['horn', -4.8, 9, 2],
  ['lens', -9.6, -1.6, 3], ['bell', -14.4, -2.6, 3], ['horn', -6.4, -7.6, 4],
  ['lens', 10, -6.4, 6], ['bell', 14.6, 2, 6], ['horn', 6.4, -0.4, 7], ['kiln', 7, 4.4, 4],
  ['lens', 5.4, 13, 2], ['lens', -5.6, 0.2, 3], ['lens', -11.5, -8.8, 5], ['lens', 10.6, 0.4, 7],
  ['bow', -3.3, 6.1, 1], ['bow', -5.2, 12.4, 2], ['bow', -3, -5, 3], ['bow', -8.6, 1.9, 4], ['bow', 4.6, -5.6, 6], ['bow', 13.8, -5.6, 6],
];
export const FOES = {
  wisp: { hp: 16, speed: 1.75, harm: 1, amber: 1, r: 0.45 },
  skitter: { hp: 11, speed: 3.1, harm: 1, amber: 1, r: 0.4 },
  hulk: { hp: 130, speed: 1.05, harm: 4, amber: 7, r: 0.95, size: 'mid', heavy: 0.5 },
  diver: { hp: 42, speed: 1.7, harm: 2, amber: 3, r: 0.6, dives: true },       // swims under the sand: only the bell and the flash reach it there
  brood: { hp: 95, speed: 1.2, harm: 3, amber: 3, r: 0.85, size: 'mid', bursts: 'wisp' },      // bursts into four wisps
  snuffer: { hp: 80, speed: 1.45, harm: 2, amber: 6, r: 0.6, douses: true },    // stops beside a building and puts it out
  undertow: { hp: 520, speed: 0.62, harm: 12, amber: 45, r: 1.9, size: 'big', heavy: 0.15 },
};
export const EVENTS = {                  // announced the day before, so there is time to plan
  fog: { name: 'ערפל סמיך', text: 'כולם רואים פחות רחוק, והענבר שווה יותר' },
  surge: { name: 'זרם חזק', text: 'היצורים מהירים יותר, אבל שבירים' },
  rain: { name: 'גשם ענבר', text: 'ענבר נשטף לחופים, רחוק מהשביל' },
  storm: { name: 'סערת ברקים', text: 'ברק פוגע בכל מי שעומד בעיגול' },
};
export const DEBUT = {                   // the night each creature first appears, and how to beat it
  4: ['צוללן החול', 'מתחבא בחול. הפעמון מקפיץ אותו'],
  6: ['אם הערפל', 'מתפצלת לארבעה כשהיא מתה'],
  7: ['המכבה', 'משתיק מבנים. רוצו אליו מהר'],
};
export const PERKS = {
  power: { name: 'חץ כבד', text: 'חצי הענבר פוגעים חזק יותר ב-35%', max: 5 },
  haste: { name: 'יד מהירה', text: 'השומר יורה מהר יותר ב-25%', max: 5 },
  multi: { name: 'חץ נוסף', text: 'עוד חץ בכל ירייה, למטרה נוספת', max: 3 },
  blast: { name: 'ענבר מתפוצץ', text: 'כל חץ פוגע גם במי שעומד ליד', max: 3 },
  crit: { name: 'עין חדה', text: 'סיכוי של 15% לפגיעה משולשת', max: 4 },
  reach: { name: 'פנס רחוק', text: 'טווח הירי גדל', max: 3 },
  swift: { name: 'מגפיים קלים', text: 'השומר רץ מהר יותר ב-12%', max: 3 },
  magnet: { name: 'מגנט ענבר', text: 'אוספים ענבר ממרחק גדול יותר', max: 3 },
  spark: { name: 'הבזק מהיר', text: 'ההבזק נטען מהר יותר ב-20%', max: 3 },
  mend: { name: 'תיקון המגדלור', text: 'המגדלור מקבל מיד 6 נקודות חיים', max: 99 },
};
export const waveConfig = (n) => {
  const list = [], add = (kind, count, start, gap) => { for (let i = 0; i < count; i++) list.push({ kind, t: start + i * gap }); };
  add('wisp', 6 + n * 4, 0, Math.max(0.35, 1.25 - n * 0.08));
  if (n >= 2) add('skitter', n * 3, 6, Math.max(0.3, 0.9 - n * 0.04));
  if (n >= 3) add('hulk', Math.ceil((n - 1) / 2), 8, 3.5);
  if (n >= 4) add('diver', Math.ceil(n / 2), 9, 1.7);
  if (n >= 6) add('brood', Math.ceil((n - 4) / 2), 11, 4);
  if (n >= 7) add('snuffer', Math.ceil((n - 5) / 2), 7, 5);
  if (n % 5 === 0) add('undertow', n > 10 ? 2 : 1, 12, 6);
  return { list: list.sort((a, b) => a.t - b.t), hp: 1.25 ** (n - 1) };
};

