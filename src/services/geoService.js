const fetch = require('node-fetch');

/**
 * Geolocation Service
 * APIs:
 *   1. OpenWeatherMap API — requires a free API key
 *      Sign up at https://openweathermap.org/api → "Current Weather Data" (free tier)
 *      Set OPENWEATHER_API_KEY in your .env file
 *   2. ip-api.com — no authentication required for non-commercial use
 *
 * Free tier limits: 60 calls/min, 1,000,000 calls/month
 * Docs: https://openweathermap.org/api/one-call-3
 */

const OWM_BASE   = 'https://api.openweathermap.org/data/2.5';
const OWM_GEO    = 'https://api.openweathermap.org/geo/1.0';

function apiKey() {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error('OPENWEATHER_API_KEY is not set in your .env file');
  return key;
}

// Map OWM icon codes → emoji
function owmIcon(iconCode) {
  const map = {
    '01d': '☀️',  '01n': '🌙',
    '02d': '🌤️',  '02n': '🌤️',
    '03d': '🌥️',  '03n': '🌥️',
    '04d': '☁️',  '04n': '☁️',
    '09d': '🌧️',  '09n': '🌧️',
    '10d': '🌦️',  '10n': '🌦️',
    '11d': '⛈️',  '11n': '⛈️',
    '13d': '❄️',  '13n': '❄️',
    '50d': '🌫️',  '50n': '🌫️',
  };
  return map[iconCode] || '🌡️';
}

// ─── Geocoding ────────────────────────────────────────────────────────────────

/**
 * Search for cities by name using OWM Geocoding API.
 * Returns up to `limit` matching locations.
 */
async function searchCity(cityName, limit = 5) {
  const url = `${OWM_GEO}/direct?q=${encodeURIComponent(cityName)}&limit=${limit}&appid=${apiKey()}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`OWM Geocoding error: ${response.status}`);
  const data = await response.json();

  return data.map(r => ({
    name:        r.name,
    country:     r.country,
    countryCode: r.country,
    state:       r.state || null,
    lat:         r.lat,
    lon:         r.lon,
    localNames:  r.local_names || {},
  }));
}

// ─── Current Weather ──────────────────────────────────────────────────────────

/**
 * Current weather + 5-day forecast (3-hour steps) by coordinates.
 * Uses /weather and /forecast endpoints (free tier — no One Call subscription needed).
 */
async function getWeatherByCoords(lat, lon) {
  const units = 'metric'; // Celsius, m/s → converted to km/h below

  const [currentRes, forecastRes] = await Promise.all([
    fetch(`${OWM_BASE}/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${apiKey()}`),
    fetch(`${OWM_BASE}/forecast?lat=${lat}&lon=${lon}&units=${units}&cnt=40&appid=${apiKey()}`),
  ]);

  if (!currentRes.ok) {
    const body = await currentRes.json().catch(() => ({}));
    throw new Error(`OWM Current Weather error ${currentRes.status}: ${body.message || currentRes.statusText}`);
  }
  if (!forecastRes.ok) {
    const body = await forecastRes.json().catch(() => ({}));
    throw new Error(`OWM Forecast error ${forecastRes.status}: ${body.message || forecastRes.statusText}`);
  }

  const cur = await currentRes.json();
  const fcast = await forecastRes.json();

  // ── Current conditions ──
  const current = {
    temperature:   Math.round(cur.main.temp),
    feelsLike:     Math.round(cur.main.feels_like),
    tempMin:       Math.round(cur.main.temp_min),
    tempMax:       Math.round(cur.main.temp_max),
    humidity:      cur.main.humidity,
    pressure:      cur.main.pressure,
    description:   cur.weather[0].description
                     .replace(/\b\w/g, c => c.toUpperCase()),  // Title-case
    icon:          owmIcon(cur.weather[0].icon),
    iconCode:      cur.weather[0].icon,
    iconUrl:       `https://openweathermap.org/img/wn/${cur.weather[0].icon}@2x.png`,
    windSpeed:     Math.round(cur.wind.speed * 3.6),  // m/s → km/h
    windDirection: cur.wind.deg,
    windGust:      cur.wind.gust ? Math.round(cur.wind.gust * 3.6) : null,
    visibility:    cur.visibility ? (cur.visibility / 1000).toFixed(1) : null, // m → km
    cloudiness:    cur.clouds.all,
    sunrise:       new Date(cur.sys.sunrise * 1000).toISOString(),
    sunset:        new Date(cur.sys.sunset  * 1000).toISOString(),
    timezone:      cur.timezone,   // offset in seconds from UTC
    observedAt:    new Date(cur.dt * 1000).toISOString(),
    cityName:      cur.name,
    countryCode:   cur.sys.country,
  };

  // ── Daily summary (collapse 3-hour slots into days) ──
  const byDay = {};
  for (const slot of fcast.list) {
    const date = slot.dt_txt.slice(0, 10);
    if (!byDay[date]) byDay[date] = [];
    byDay[date].push(slot);
  }

  const daily = Object.entries(byDay).slice(0, 5).map(([date, slots]) => {
    const temps   = slots.map(s => s.main.temp);
    const noonish = slots.find(s => s.dt_txt.includes('12:00')) || slots[Math.floor(slots.length / 2)];
    return {
      date,
      maxTemp:     Math.round(Math.max(...temps)),
      minTemp:     Math.round(Math.min(...temps)),
      description: noonish.weather[0].description.replace(/\b\w/g, c => c.toUpperCase()),
      icon:        owmIcon(noonish.weather[0].icon),
      iconCode:    noonish.weather[0].icon,
      iconUrl:     `https://openweathermap.org/img/wn/${noonish.weather[0].icon}.png`,
      humidity:    Math.round(slots.reduce((s, x) => s + x.main.humidity, 0) / slots.length),
      windSpeed:   Math.round(slots.reduce((s, x) => s + x.wind.speed,    0) / slots.length * 3.6),
      pop:         Math.round(Math.max(...slots.map(s => s.pop || 0)) * 100), // % chance of rain
    };
  });

  return { current, daily };
}

/**
 * Convenience: look up city name then fetch weather.
 */
async function getWeatherByCity(cityName) {
  const cities = await searchCity(cityName, 1);
  if (!cities.length) throw new Error(`City not found: "${cityName}"`);
  const city = cities[0];
  const weather = await getWeatherByCoords(city.lat, city.lon);
  return { city, weather };
}

// ─── IP Geolocation ───────────────────────────────────────────────────────────

/**
 * Detect approximate location from the server's outbound IP.
 * Uses ip-api.com (free, no key, non-commercial).
 */
async function getLocationFromIP() {
  const url = 'http://ip-api.com/json/?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp';
  const response = await fetch(url);
  if (!response.ok) throw new Error(`ip-api error: ${response.status}`);
  const data = await response.json();
  if (data.status !== 'success') throw new Error('Location detection failed');
  return {
    city:        data.city,
    region:      data.regionName,
    country:     data.country,
    countryCode: data.countryCode,
    lat:         data.lat,
    lon:         data.lon,
    timezone:    data.timezone,
    isp:         data.isp,
  };
}

module.exports = { searchCity, getWeatherByCoords, getWeatherByCity, getLocationFromIP };
