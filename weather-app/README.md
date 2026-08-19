# Skyline — Weather Forecast Dashboard

A split-screen weather dashboard: search or geolocate on the left, a
condition-matched video backdrop with live temperature/humidity on the
right, and a 5-day forecast chart below the fold.

## Setup

1. Get a free API key at https://home.openweathermap.org/users/sign_up
   (takes a couple minutes; new keys can take up to ~1 hour to activate).
2. Open `index.html` in a browser (or run a local server — see below).
3. Paste your key into the "Paste your OpenWeather API key" box at the top
   and click **Save key**. It's kept in memory for the session only, not
   stored anywhere on disk.
4. Search a city, or click **Use my current location**.

### Running locally
Opening `index.html` directly works for the API calls, but browsers block
geolocation on `file://` pages in some cases. If "Use my current location"
doesn't prompt for permission, serve the folder instead:

```bash
# Python 3
python -m http.server 8000
# then visit http://localhost:8000
```

## Adding the background videos

The four weather conditions are mapped to video files that **you provide**
(short, muted, looping clips — 5–10 seconds is plenty):

```
videos/
  sunny.mp4
  clear.mp4
  hazy.mp4
  rainy.mp4
```

Free sources: Pexels Videos, Coverr, Mixkit. Search "sunny sky timelapse",
"clear night sky", "foggy city", "rain window" — anything short and
loop-friendly. Until you add real files, a matching gradient background is
shown instead, so the app still looks complete.

The condition → video mapping lives in `script.js` in the
`CONDITION_TO_VIDEO` object, and is driven by OpenWeather's `weather.main`
field (`Clear`, `Clouds`, `Rain`, `Mist`, etc.) — you can widen or narrow
the mapping there.

## Project structure

```
weather-app/
  index.html      structure/markup
  style.css       design system (tokens at the top of the file)
  script.js       API calls, geolocation, condition mapping, chart
  videos/         (empty — add your 4 clips here)
  README.md
```

## What each part is doing (for your own understanding / interview prep)

- **Current weather**: `GET /data/2.5/weather` — one snapshot for "now".
- **Forecast**: `GET /data/2.5/forecast` — 5 days of data in 3-hour steps
  (40 entries). `aggregateToDaily()` in `script.js` groups those by
  calendar date and picks the reading closest to 12:00 as representative,
  while true daily high/low come from the min/max across all steps that day.
- **Geolocation**: `navigator.geolocation.getCurrentPosition()` — browser
  API, no key needed; only the *weather* lookup needs OpenWeather.
- **Chart**: Chart.js line chart with a secondary y-axis for humidity, so
  temperature and humidity trends are readable on the same graph without
  one squashing the other's scale.

## Ideas to extend it (good "next steps" to mention in an interview)

- Cache the last-searched city in `localStorage` so it loads on return
  visits (skip the API key itself for security — keep that session-only).
- Add a loading spinner/skeleton while the fetch is in flight.
- Debounce a live city-suggestion dropdown using OpenWeather's Geocoding API.
- Swap °C/°F with a toggle (the `units=metric` query param controls this).
- Deploy on GitHub Pages / Netlify and note in your README that visitors
  need their own free API key (never ship a real key in a public repo).
