// Generated from widget/widget.js: the same calculation the widget runs.
window.salah = (() => {
const DAY = 86400000, HOUR = 3600000, MIN = 60000;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const sayDay = (day, locale, options) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// Fajr and Isha angles below the horizon. Makkah (Umm al-Qura): Isha is 90 minutes after Maghrib.
const METHODS = { "Makkah": { fajr: 18.5, minutes: 90 }, "Karachi": { fajr: 18, isha: 18 }, "Muslim World League": { fajr: 18, isha: 17 }, "Egypt": { fajr: 19.5, isha: 17.5 }, "North America": { fajr: 15, isha: 15 } };
const CHOICES = Object.keys(METHODS).flatMap(m => [m + ", Hanafi Asr", m + ", Shafi Asr"]);

const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), tan = d => Math.tan(d * R);
const sun = t => {   // declination in degrees, equation of time in hours
  const d = t / DAY - 10957.5, g = 357.529 + 0.98560028 * d, q = 280.459 + 0.98564736 * d;
  const L = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
  const ra = Math.atan2(cos(e) * sin(L), cos(L)) / R, eq = (((q - ra) % 360) + 540) % 360 - 180;
  return { decl: Math.asin(sin(e) * sin(L)) / R, eq: eq / 15 };
};
const timesOf = (day, place, zone, choice) => {
  const [name, school] = choice.split(", "), method = METHODS[name] ?? METHODS.Makkah;
  const lat = Math.max(-65, Math.min(65, place.lat)), base = day * DAY + (12 - place.lon / 15) * HOUR;
  let noon = base - sun(base).eq * HOUR;
  const off = day - dayOf(noon, zone);   // zones far from their own meridian
  noon += off * DAY;
  const at = (altitude, sign) => {   // when the sun stands at this altitude, NaN if never
    let t = noon;
    for (let i = 0; i < 4; i++) {
      const s = sun(t), a = altitude(s.decl);
      const h = Math.acos((sin(a) - sin(lat) * sin(s.decl)) / (cos(lat) * cos(s.decl))) / R / 15;
      if (isNaN(h)) return NaN;
      t = base + off * DAY - s.eq * HOUR + sign * h * HOUR;
    }
    return t;
  };
  const sunrise = at(() => -0.833, -1), maghrib = at(() => -0.833, 1), night = DAY - (maghrib - sunrise);
  const asr = at(decl => Math.atan(1 / ((school === "Shafi Asr" ? 1 : 2) + tan(Math.abs(lat - decl)))) / R, 1);
  // Far north and south twilight can last all night: then a share of the night by the angle.
  const far = (t, angle, edge, sign) => { const limit = edge + sign * night * angle / 60; return isNaN(t) || sign * (t - limit) > 0 ? limit : t; };
  const fajr = far(at(() => -method.fajr, -1), method.fajr, sunrise, -1);
  const isha = method.minutes ? maghrib + method.minutes * MIN : far(at(() => -method.isha, 1), method.isha, maghrib, 1);
  const r = t => Math.round(t / MIN) * MIN;
  return [["Fajr", r(fajr)], ["Zuhr", r(noon) + (method.minutes ? 0 : MIN)], ["Asr", r(asr)], ["Maghrib", r(maghrib)], ["Isha", r(isha)]].map(([name, at]) => ({ name, at }));
};
return { timesOf, dayOf, sun, CHOICES };
})();
