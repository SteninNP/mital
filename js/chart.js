import { SIGNS, PRODUCTS, FOCUS_STONES } from "./data.js?v=6";

const SUN_RANGES = [
  { id: "capricorn", start: [12, 22], end: [1, 19] },
  { id: "aquarius", start: [1, 20], end: [2, 18] },
  { id: "pisces", start: [2, 19], end: [3, 20] },
  { id: "aries", start: [3, 21], end: [4, 19] },
  { id: "taurus", start: [4, 20], end: [5, 20] },
  { id: "gemini", start: [5, 21], end: [6, 20] },
  { id: "cancer", start: [6, 21], end: [7, 22] },
  { id: "leo", start: [7, 23], end: [8, 22] },
  { id: "virgo", start: [8, 23], end: [9, 22] },
  { id: "libra", start: [9, 23], end: [10, 22] },
  { id: "scorpio", start: [10, 23], end: [11, 21] },
  { id: "sagittarius", start: [11, 22], end: [12, 21] }
];

export function signById(id) {
  return SIGNS.find((sign) => sign.id === id);
}

export function sunSignFromDate(date) {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  for (const range of SUN_RANGES) {
    if (range.start[0] === range.end[0]) {
      if (month === range.start[0] && day >= range.start[1] && day <= range.end[1]) {
        return signById(range.id);
      }
    } else if (
      (month === range.start[0] && day >= range.start[1]) ||
      (month === range.end[0] && day <= range.end[1])
    ) {
      return signById(range.id);
    }
  }
  return signById("capricorn");
}

function signFromLongitude(lon) {
  const index = Math.floor((((lon % 360) + 360) % 360) / 30);
  return SIGNS[index];
}

export function moonSignFromDate(date) {
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const days = (date.getTime() - knownNewMoon) / 86400000;
  const moonLon = (days * 13.176396) % 360;
  return signFromLongitude(moonLon);
}

export function risingSignFromTime(sun, timeValue) {
  if (!timeValue) return null;
  const [hours, minutes] = timeValue.split(":").map(Number);
  const hour = hours + minutes / 60;
  const sunIndex = SIGNS.findIndex((sign) => sign.id === sun.id);
  const offset = Math.floor((hour - 6 + 24) % 24 / 2);
  return SIGNS[(sunIndex + offset) % 12];
}

export function readChart({ date, time, focus }) {
  const birth = new Date(`${date}T${time || "12:00"}:00`);
  const sun = sunSignFromDate(birth);
  const moon = moonSignFromDate(birth);
  const rising = risingSignFromTime(sun, time);
  const focusStones = FOCUS_STONES[focus] || FOCUS_STONES.balance;
  const wanted = new Set([
    ...sun.stones,
    ...moon.stones,
    ...(rising ? rising.stones : []),
    ...focusStones
  ]);

  const recommended = PRODUCTS.filter((product) =>
    product.stones.some((stone) => wanted.has(stone)) ||
    product.signs.includes(sun.id)
  ).slice(0, 6);

  return { sun, moon, rising, focusStones, recommended, birth };
}
