/* ============================================
   CONFIG
   ============================================
   Note: the API key lives in memory only (a JS variable), not localStorage.
   That means it resets on page refresh — on purpose, so you don't
   accidentally ship a key baked into a deployed page. If you want it to
   persist across refreshes on your own machine, you can swap the two
   lines marked below for localStorage calls.
*/
let OPENWEATHER_API_KEY = "";

const BASE_URL = "https://api.openweathermap.org/data/2.5";

// Maps OpenWeather's "main" condition field to one of our 4 stored videos.
// Full list of possible values: https://openweathermap.org/weather-conditions
const CONDITION_TO_VIDEO = {
  Clear: "clear",
  Clouds: "sunny",       // partly cloudy still reads as "sunny" visually
  Rain: "rainy",
  Drizzle: "rainy",
  Thunderstorm: "rainy",
  Snow: "rainy",         // only 4 clips available; snow falls into the "wet weather" bucket
  Mist: "hazy",
  Smoke: "hazy",
  Haze: "hazy",
  Dust: "hazy",
  Fog: "hazy",
  Sand: "hazy",
  Ash: "hazy",
  Squall: "rainy",
  Tornado: "rainy",
};

// Fallback gradient per bucket, shown if the video file isn't present yet
const CONDITION_TO_GRADIENT = {
  sunny: "linear-gradient(160deg, #3a5a8c, #f2b84b40 120%)",
  clear: "linear-gradient(160deg, #1c2a4a, #0b1220 70%)",
  hazy: "linear-gradient(160deg, #556075, #2b3446 80%)",
  rainy: "linear-gradient(160deg, #22344f, #101b30 80%)",
};

const WEATHER_ICON = {
  Clear: "☀️",
  Clouds: "⛅",
  Rain: "🌧️",
  Drizzle: "🌦️",
  Thunderstorm: "⛈️",
  Snow: "❄️",
  Mist: "🌫️",
  Smoke: "🌫️",
  Haze: "🌫️",
  Dust: "🌫️",
  Fog: "🌫️",
};

/* ============================================
   DOM REFERENCES
   ============================================ */
const apiKeyForm = document.getElementById("apiKeyForm");
const apiKeyInput = document.getElementById("apiKeyInput");
const apiKeyStatus = document.getElementById("apiKeyStatus");

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const geoBtn = document.getElementById("geoBtn");
const errorMsg = document.getElementById("errorMsg");

const cityName = document.getElementById("cityName");
const conditionText = document.getElementById("conditionText");
const tempValue = document.getElementById("tempValue");
const humidityValue = document.getElementById("humidityValue");
const highLowValue = document.getElementById("highLowValue");

const factFeelsLike = document.getElementById("factFeelsLike");
const factWind = document.getElementById("factWind");
const factPressure = document.getElementById("factPressure");
const factSun = document.getElementById("factSun");
const quickFacts = document.getElementById("quickFacts");

const weatherVideo = document.getElementById("weatherVideo");
const weatherVideoSource = document.getElementById("weatherVideoSource");
const videoFallback = document.getElementById("videoFallback");

const forecastCards = document.getElementById("forecastCards");
let forecastChart = null; // holds the Chart.js instance so we can destroy/redraw it

/* ============================================
   API KEY HANDLING
   ============================================ */
apiKeyForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const key = apiKeyInput.value.trim();
  if (!key) {
    setApiKeyStatus("Enter a key before saving.", "err");
    return;
  }
  OPENWEATHER_API_KEY = key;
  setApiKeyStatus("Key saved for this session ✓", "ok");
});

function setApiKeyStatus(message, type) {
  apiKeyStatus.textContent = message;
  apiKeyStatus.className = "api-key-status " + (type || "");
}

/* ============================================
   SEARCH + GEOLOCATION HANDLERS
   ============================================ */
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    showError("Type a city name first.");
    return;
  }
  loadWeatherByCity(city);
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Geolocation isn't supported in this browser.");
    return;
  }
  geoBtn.disabled = true;
  geoBtn.textContent = "Locating…";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      loadWeatherByCoords(latitude, longitude);
      resetGeoBtn();
    },
    (err) => {
      showError("Couldn't get your location. Check browser permissions and try again.");
      resetGeoBtn();
    },
    { timeout: 10000 }
  );
});

function resetGeoBtn() {
  geoBtn.disabled = false;
  geoBtn.innerHTML = '<span class="geo-dot"></span> Use my current location';
}

/* ============================================
   FETCH + ORCHESTRATION
   ============================================ */
async function loadWeatherByCity(city) {
  if (!requireApiKey()) return;
  clearError();
  try {
    const current = await fetchJSON(
      `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${OPENWEATHER_API_KEY}`
    );
    const forecast = await fetchJSON(
      `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${OPENWEATHER_API_KEY}`
    );
    renderCurrent(current);
    renderForecast(forecast);
  } catch (err) {
    handleFetchError(err);
  }
}

async function loadWeatherByCoords(lat, lon) {
  if (!requireApiKey()) return;
  clearError();
  try {
    const current = await fetchJSON(
      `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`
    );
    const forecast = await fetchJSON(
      `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`
    );
    renderCurrent(current);
    renderForecast(forecast);
  } catch (err) {
    handleFetchError(err);
  }
}

function requireApiKey() {
  if (!OPENWEATHER_API_KEY) {
    showError("Save your OpenWeather API key at the top of the page first.");
    return false;
  }
  return true;
}

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 401) throw new Error("Invalid API key. Double-check the key you saved.");
    if (res.status === 404) throw new Error("City not found. Check the spelling and try again.");
    throw new Error("Something went wrong fetching weather data.");
  }
  return res.json();
}

function handleFetchError(err) {
  showError(err.message || "Unexpected error. Please try again.");
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.hidden = false;
}

function clearError() {
  errorMsg.hidden = true;
  errorMsg.textContent = "";
}

/* ============================================
   RENDER: CURRENT CONDITIONS
   ============================================ */
function renderCurrent(data) {
  const main = data.weather[0].main;
  const description = data.weather[0].description;

  cityName.textContent = `${data.name}, ${data.sys.country}`;
  conditionText.textContent = description;
  tempValue.textContent = Math.round(data.main.temp);
  humidityValue.textContent = `${data.main.humidity}%`;
  highLowValue.textContent = `${Math.round(data.main.temp_max)}° / ${Math.round(data.main.temp_min)}°`;

  factFeelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;
  factWind.textContent = `${data.wind.speed} m/s`;
  factPressure.textContent = `${data.main.pressure} hPa`;
  factSun.textContent = `${formatTime(data.sys.sunrise, data.timezone)} / ${formatTime(data.sys.sunset, data.timezone)}`;
  quickFacts.hidden = false;

  applyWeatherVisual(main);
}

function formatTime(unixSeconds, timezoneOffsetSeconds) {
  const date = new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
  return date.toISOString().substring(11, 16); // HH:MM UTC-shifted to local
}

function applyWeatherVisual(mainCondition) {
  const bucket = CONDITION_TO_VIDEO[mainCondition] || "clear";
  const videoPath = `videos/${bucket}.mp4`;

  weatherVideoSource.src = videoPath;
  weatherVideo.load();
  weatherVideo.play().catch(() => {
    /* Autoplay can be blocked before user interaction — the gradient
       fallback below covers that case visually. */
  });

  videoFallback.style.background = CONDITION_TO_GRADIENT[bucket];

  // If the video file 404s (not added yet), hide it so the fallback shows
  weatherVideo.onerror = () => {
    weatherVideo.style.opacity = "0";
  };
  weatherVideo.oncanplay = () => {
    weatherVideo.style.opacity = "1";
  };
}

/* ============================================
   RENDER: 5-DAY FORECAST (chart + cards)
   ============================================ */
function renderForecast(data) {
  const daily = aggregateToDaily(data.list);

  renderForecastCards(daily);
  renderForecastChart(daily);
}

// OpenWeather's free /forecast endpoint returns data in 3-hour steps.
// We group those into calendar days and take the midday reading (closest
// to 12:00) as representative, plus true daily min/max.
function aggregateToDaily(list) {
  const byDate = {};

  list.forEach((entry) => {
    const date = entry.dt_txt.split(" ")[0];
    if (!byDate[date]) byDate[date] = [];
    byDate[date].push(entry);
  });

  const dates = Object.keys(byDate).slice(0, 5);

  return dates.map((date) => {
    const entries = byDate[date];
    const temps = entries.map((e) => e.main.temp);
    const humidities = entries.map((e) => e.main.humidity);

    const midday = entries.reduce((closest, e) => {
      const hour = parseInt(e.dt_txt.split(" ")[1].split(":")[0], 10);
      const closestHour = parseInt(closest.dt_txt.split(" ")[1].split(":")[0], 10);
      return Math.abs(hour - 12) < Math.abs(closestHour - 12) ? e : closest;
    });

    return {
      date,
      label: new Date(date).toLocaleDateString(undefined, { weekday: "short" }),
      high: Math.round(Math.max(...temps)),
      low: Math.round(Math.min(...temps)),
      avgHumidity: Math.round(humidities.reduce((a, b) => a + b, 0) / humidities.length),
      main: midday.weather[0].main,
    };
  });
}

function renderForecastCards(daily) {
  forecastCards.innerHTML = daily
    .map(
      (day) => `
      <div class="forecast-card">
        <div class="day">${day.label}</div>
        <div class="icon">${WEATHER_ICON[day.main] || "🌤️"}</div>
        <div class="hi-lo">
          <span class="hi">${day.high}°</span> / <span class="lo">${day.low}°</span>
        </div>
      </div>`
    )
    .join("");
}

function renderForecastChart(daily) {
  const ctx = document.getElementById("forecastChart").getContext("2d");

  if (forecastChart) forecastChart.destroy();

  forecastChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: daily.map((d) => d.label),
      datasets: [
        {
          label: "High °C",
          data: daily.map((d) => d.high),
          borderColor: "#f2b84b",
          backgroundColor: "#f2b84b33",
          tension: 0.35,
          fill: true,
        },
        {
          label: "Low °C",
          data: daily.map((d) => d.low),
          borderColor: "#4fd1c5",
          backgroundColor: "#4fd1c533",
          tension: 0.35,
          fill: true,
        },
        {
          label: "Humidity %",
          data: daily.map((d) => d.avgHumidity),
          borderColor: "#6fa8ff",
          borderDash: [4, 4],
          yAxisID: "y1",
          tension: 0.35,
          pointRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: "#eaf2ff", font: { family: "Inter" } } },
      },
      scales: {
        x: { ticks: { color: "#8fa3bf" }, grid: { color: "#223052" } },
        y: {
          ticks: { color: "#8fa3bf" },
          grid: { color: "#223052" },
          title: { display: true, text: "°C", color: "#8fa3bf" },
        },
        y1: {
          position: "right",
          ticks: { color: "#8fa3bf" },
          grid: { drawOnChartArea: false },
          title: { display: true, text: "Humidity %", color: "#8fa3bf" },
          min: 0,
          max: 100,
        },
      },
    },
  });
}
