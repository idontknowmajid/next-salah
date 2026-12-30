# Next Salah

The next prayer and its time, on your iPhone Lock Screen. A small, free widget that runs in the Claude app.

**Website and live demo:** https://next-salah.pages.dev

- Five start times only: Fajr, Zuhr, Asr, Maghrib, Isha
- City found automatically from your location
- Makkah (Umm al-Qura), Karachi, Muslim World League, Egypt or North America, each with Hanafi or Shafi Asr
- Calculated from the sun's position, with no prayer-time website or API
- Lock Screen and Home Screen sizes, light and dark

## Get it

You need iOS 26.4 or later and the newest Claude app.

1. Copy everything in [`website/prompt.md`](website/prompt.md).
2. Paste it into a new chat in the Claude app and send it.
3. Open the widget card, tap Review or Allow, and allow location.
4. Touch and hold your Lock Screen, tap Customize, add "Widgets" from Claude, then choose Next Salah.

## Settings

| Setting | What it does |
| --- | --- |
| Look (1, 2 or 3) | Names first, times first, or five across (medium size) |
| Sunni times | Calculation method and Asr school |
| Show the other 2 | For a second Lock Screen copy with the remaining two prayers |

## Files

- `widget/` is the widget itself
- `website/` is the website. `website/engine.js` is the calculation part of `widget/widget.js`

## Accuracy

Calculated times can differ from a mosque's timetable by a few minutes. Where they differ, follow your mosque. Above 65 degrees latitude the times are approximations. If a time looks wrong, open an issue with your city, the date and the method.

## Contact

Built by Mohd Majid. I build small, useful tools and websites. For work, email majid96964@gmail.com.

## License

MIT. An independent project, not made or endorsed by Anthropic or Apple.
