Build me an iPhone widget for the Claude app called "Next Salah". Use your iphone-widget-builder skill. The finished code is at the end of this prompt: use it exactly as written. Do not redesign, rename, simplify or "improve" anything. Don't ask me questions; build it, run the skill's checker, and publish it.

## What it is
A minimal widget that shows today's five Sunni prayer start times for wherever I am, so I never have to google them. It must be readable at a glance. The one thing that stands out is the next prayer and its time.

## Behaviour
- Prayers, in this order and spelling: Fajr, Zuhr, Asr, Maghrib, Isha. Start times only: no sunrise, no qaza times, no date, no countdown.
- City is automatic from the phone's location. No city picker. With no location, show dashes and "Waiting for location".
- Times are calculated on the device from the sun's position. No prayer-time website or API.
- Default: Makkah (Umm al-Qura), Hanafi Asr. Fajr is 18.5 degrees, Isha is 90 minutes after Maghrib.
- Other methods: Karachi 18/18, Muslim World League 18/17, Egypt 19.5/17.5, North America 15/15 (Fajr/Isha degrees). Each comes with Hanafi or Shafi Asr.
- After Isha, it moves on to tomorrow's times. The picture changes at each prayer time, and location refreshes hourly.
- 12 or 24 hour clock follows the phone. In 12 hour mode, leave out AM and PM.

## Settings
1. "Look (1, 2 or 3)", default 1. 1 = names first, 2 = times first, 3 = five across (medium size only).
2. "Sunni times", default "Makkah, Hanafi Asr". Lists the 10 method and Asr combinations.
3. "Show the other 2", default off. For a second Lock Screen copy that shows the remaining two prayers and the city.

## Design
- White ground in light mode (#FFFFFF), near-black in dark mode (#101413). Ink text #14181A / #F0F4F2.
- One accent only, deep green #0B6B4F / #5CC9A0. The next prayer is bold green on a soft green band, #E2F1EB / #1D3A30.
- System font. No icons, pictures, gradients or decoration.

## Sizes
- Small: next prayer name in green, its time very large, the prayer after it on one line below.
- Medium: city on top, then the five prayers as a list, or five across in look 3.
- Large: city, five roomy rows, and the calculation method in small gray text at the bottom.
- Extra large and extra wide: the same list plus a "Next days" table for the next five days.
- Lock Screen rectangle: three even lines like Apple's World Clock, next prayer always first, names in capitals.
- Lock Screen circle: short name of the next prayer and its time.
- Line above the Lock Screen clock: next prayer and its time, for example "Asr 3:41".

## How to build it
1. Create the widget with the skill and save the two files below as `widget.js` and `widget.json`.
2. Copy `widget.js` character for character. If this prompt's description and the code ever differ, the code wins.
3. In `widget.json`, change only the `skill` and `harness` version values, and only if your skill's checker requires it.
4. Run the skill's checker to generate `preview.json`. Never write that file by hand. If the checker rejects something, make the smallest fix that passes and tell me exactly what you changed.
5. Publish it, then tell me in a few short steps how to add it to my Home Screen and Lock Screen.

If you don't have the iphone-widget-builder skill, stop and tell me instead of building a web page.

## widget.js

````js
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
const NAMES = ["Fajr","Zuhr", "Asr", "Maghrib", "Isha"];
// The day that shows: after Isha it is tomorrow. coming: what is next, in order.
const view = ctx => {
  const place = ctx.state.place, choice = settingsOf(ctx).option, zone = ctx.timeZone;
  if (!place) return { rows: NAMES.map(name => ({ name })), next: -1, coming: [] };
  const of = d => timesOf(d, place, zone, choice);
  let day = dayOf(ctx.now, zone) - 1, rows = of(day);
  while (rows[4].at <= ctx.now) rows = of(++day);
  const next = rows.findIndex(p => p.at > ctx.now);
  return { rows, day, next, place, of, coming: [...rows.slice(next), ...of(day + 1)] };
};
const clock = (ctx, t) => !t ? "–" : formatOf("en-US", { timeZone: ctx.timeZone, hour: ctx.units?.hours === 24 ? "2-digit" : "numeric", minute: "2-digit", hourCycle: ctx.units?.hours === 24 ? "h23" : "h12" }).format(new Date(t)).replace(/\s?[AP]M/i, "");

const P = (light, dark) => ({ light, dark }), FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFFFFF", "#101413"), INK = P("#14181A", "#F0F4F2"), GRAY = P("#14181AB3", "#F0F4F2B3"), GREEN = P("#0B6B4F", "#5CC9A0"), BAND = P("#E2F1EB", "#1D3A30");
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: GREEN, color: INK, ...FULL };
const cityOf = ctx => ctx.state.place ? ctx.state.place.city || "Current location" : "Waiting for location";

// 1 line: the name and its time. The next one is bold on a green band.
// The setting "number" picks the look: 1 names first, 2 times first, 3 five across (medium only).
const row = (ctx, p, on, font, height, side) => {
  const color = on ? GREEN : INK, first = settingsOf(ctx).number === 2;
  const name = t(p.name, font, on ? "bold" : "regular", { color, ...LEFT });
  const time = t(clock(ctx, p.at), font, on ? "bold" : "semibold", { color, monospacedDigit: true, ...(first ? { width: font * 3.8, frameAlign: "leading" } : { fixedSize: true }) });
  return HStack({ spacing: 6, height, padding: { horizontal: side }, maxWidth: "infinity", background: on ? BAND : "clear", cornerRadius: height < 30 ? 7 : 10 }, first ? [time, name] : [name, time]);
};
const across = (ctx, v) => HStack({ spacing: 0, maxWidth: "infinity" }, v.rows.map((p, i) => {
  const on = i === v.next, color = on ? GREEN : INK;
  return VStack({ spacing: 6, height: 72, maxWidth: "infinity", background: on ? BAND : "clear", cornerRadius: 12 }, t(p.name, 13, on ? "bold" : "regular", { color }), t(clock(ctx, p.at), 17, on ? "bold" : "semibold", { color }));
}));
const list = (ctx, v, font, height, side, from = 0, to = 5) => VStack({ spacing: 0, maxWidth: "infinity" }, v.rows.slice(from, to).map((p, i) => row(ctx, p, i + from === v.next, font, height, side)));
const head = (ctx, font, height, side) => t(cityOf(ctx), font, "regular", { color: GRAY, minScale: 0.8, height, padding: { horizontal: side }, maxWidth: "infinity", frameAlign: "topLeading" });
// The start times of the days that follow, only in the extra large sizes.
const week = (ctx, v, pitch) => {
  const wide = p => p.name === "Maghrib" ? { width: 62 } : { maxWidth: "infinity" };
  const cell = (s, p, o) => t(s, 13, "regular", { frameAlign: "trailing", monospacedDigit: true, ...wide(p), ...o });
  return VStack({ spacing: 0, align: "leading", maxWidth: "infinity", padding: { horizontal: 4 } },
    t("Next days", 15, "semibold", { height: 26, frameAlign: "topLeading" }),
    HStack({ spacing: 0, height: 20 }, t("", 13, "regular", { width: 32 }), v.rows.map(p => cell(p.name, p, { color: GRAY }))),
    [1, 2, 3, 4, 5].map(i => HStack({ spacing: 0, height: pitch }, t(v.place ? sayDay(v.day + i, "en-US", { weekday: "short" }) : "–", 13, "semibold", { width: 32, frameAlign: "leading" }),
      (v.place ? v.of(v.day + i) : v.rows).map(p => cell(clock(ctx, p.at), p)))));
};
const SHORT = { "Fajr": "Fajr", "Zuhr": "Zuhr", "Asr": "Asr", "Maghrib": "Magh", "Isha": "Isha" };

widget = {
  layout: 2,
  settings: {
    number: { title: "Look (1, 2 or 3)", type: "number", min: 1, max: 3, step: 1, default: 1 },
    option: { title: "Sunni times", type: "list", choices: CHOICES, default: "Makkah, Hanafi Asr" },
    enabled: { title: "Show the other 2", type: "toggle", default: false },   // Lock Screen: a second copy beside the first
  },
  initialState: { place: null },
  refreshMinutes: 60,
  async load(ctx) {
    try {
      const p = await location.current({ maxAge: 900, place: true });
      ctx.state.place = { lat: Math.round(p.latitude * 100) / 100, lon: Math.round(p.longitude * 100) / 100, city: p.place?.city || p.place?.name || "" };
    } catch (e) {
      if (!ctx.state.place) throw e;
      ctx.state.place = null;
    }
  },
  timeline(ctx) {   // a new picture at each time of the list
    const v = view(ctx);
    return v.place ? [...v.coming, ...v.of(v.day + 2)].slice(0, 12).map(p => ({ at: p.at + 1000, state: {} })) : [];
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, v = view(ctx), [a, b] = v.coming;
    if (f === "small")
      return VStack({ ...root, padding: 4, align: "leading", spacing: 0 },
        t(a ? a.name : "Prayer times", 17, "semibold", { color: GREEN }),
        t(a ? clock(ctx, a.at) : "–:–", 48, "bold", { accentable: true, contentTransition: "numericText", minScale: 0.7 }), Spacer(),
        b ? HStack({ spacing: 6, maxWidth: "infinity" }, t(b.name, 17, "regular", LEFT), t(clock(ctx, b.at), 17, "semibold", { fixedSize: true })) : t(cityOf(ctx), 15, "regular", { color: GRAY, minScale: 0.8 }));
    if (f === "medium")
      return settingsOf(ctx).number === 3 ? VStack({ ...root, spacing: 0 }, head(ctx, 13, 20, 8), Spacer(), across(ctx, v), Spacer())
        : VStack({ ...root, spacing: 0 }, head(ctx, 13, 17, 8), list(ctx, v, 15, 21, 8));
    if (f === "extraWide")
      return HStack({ ...root, spacing: 28, align: "top" }, VStack({ spacing: 0, maxWidth: "infinity" }, head(ctx, 15, 32, 12), list(ctx, v, 20, 57, 12)), week(ctx, v, 53));
    const xl = f === "extraLarge";
    return VStack({ ...root, spacing: 0 }, head(ctx, 15, 32, 12), list(ctx, v, 20, xl ? 58 : 52, 12), Spacer(), xl ? week(ctx, v, 24) : t("Based on " + settingsOf(ctx).option, 13, "regular", { color: GRAY, minScale: 0.8, padding: { horizontal: 12 }, ...LEFT }));
  },
  lockScreen: {
    circular: ctx => { const [a] = view(ctx).coming; return VStack({ spacing: 0 }, Text(a ? SHORT[a.name] : "Next", { font: 13, lineLimit: 1 }), Text(clock(ctx, a?.at), { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    // 3 even lines, as in a world clock: the next prayer is always the first.
    rectangular: ctx => {
      const { coming } = view(ctx), [a] = coming, later = settingsOf(ctx).enabled;
      const line = (p, i) => HStack({ spacing: 4, maxWidth: "infinity" }, Text(p.name.toUpperCase(), { font: 15, weight: "semibold", lineLimit: 1, maxWidth: "infinity", frameAlign: "leading" }), Text(clock(ctx, p.at), { font: 15, weight: i || later ? "regular" : "semibold", lineLimit: 1, monospacedDigit: true, fixedSize: true }));
      if (!a) return VStack({ align: "leading", maxWidth: "infinity", frameAlign: "leading" }, Text("Prayer times", { font: 15, weight: "semibold", lineLimit: 1 }), Text("Waiting for location", { font: 13, lineLimit: 1 }));
      return VStack({ spacing: 0, align: "leading", maxWidth: "infinity" }, (later ? coming.slice(3, 5) : coming.slice(0, 3)).map(line), later ? Text(cityOf(ctx), { font: 15, color: "secondary", lineLimit: 1, minScale: 0.7 }) : null);
    },
    inline: ctx => { const [a] = view(ctx).coming; return Text(a ? a.name + " " + clock(ctx, a.at) : "Prayer times"); },
  },
};
````

## widget.json

````json
{
 "skill": "f578aba9.3ad66342",
 "harness": "1.1",
 "name": "Next Salah",
 "prompt": "A minimalistic iPhone lock screen widget with today's Islamic prayer times (Sunni, in a setting), so I never have to google Asr time in any city. Show the 5 prayer start times, no qaza times, readable very fast on the lock screen. City automatic. Based on Umm al-Qura, Makkah, with Hanafi Asr. The line above the clock shows the next prayer and its time. Simple to read, not a lot of data: like the plain list of names and times in Google's prayer times result, but better. On the lock screen it looks like Apple's own World Clock widget: 3 even lines, very minimalistic and smart. City name on top, no date or day. Three looks to choose from: one list, times first, five across.",
 "look": {
  "level": 1,
  "style": "Timetable card",
  "idea": "Which prayer is next and when it starts",
  "hero": "The next prayer and its start time",
  "archetype": "color-coded list",
  "palette": "white or near-black ground, ink text, one deep green band",
  "type": "default, next row bold"
 },
 "hosts": [],
 "location": true,
 "input": true,
 "settings": [],
 "connector": null,
 "updates": [
  {
   "kind": "poll",
   "origin": "inferred",
   "minutes": 60
  },
  {
   "kind": "clock",
   "origin": "inferred",
   "every": 60
  }
 ]
}
````
