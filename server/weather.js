export const AU_CITIES = {
  Melbourne: { lat: -37.8136, lon: 144.9631, timezone: 'Australia/Melbourne', state: 'VIC' },
  Sydney: { lat: -33.8688, lon: 151.2093, timezone: 'Australia/Sydney', state: 'NSW' },
  Brisbane: { lat: -27.4698, lon: 153.0251, timezone: 'Australia/Brisbane', state: 'QLD' },
  Perth: { lat: -31.9505, lon: 115.8605, timezone: 'Australia/Perth', state: 'WA' },
  Adelaide: { lat: -34.9285, lon: 138.6007, timezone: 'Australia/Adelaide', state: 'SA' },
  Hobart: { lat: -42.8821, lon: 147.3272, timezone: 'Australia/Hobart', state: 'TAS' },
  Canberra: { lat: -35.2809, lon: 149.1300, timezone: 'Australia/Canberra', state: 'ACT' },
  Darwin: { lat: -12.4634, lon: 130.8456, timezone: 'Australia/Darwin', state: 'NT' },
};

const WMO_LABELS = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Rime fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle',
  61: 'Light rain', 63: 'Moderate rain', 65: 'Heavy rain',
  71: 'Light snow', 80: 'Light showers', 81: 'Rain showers', 82: 'Heavy showers',
  95: 'Thunderstorm',
};

const cache = new Map();
const CACHE_TTL_MS = 15 * 60000;

export async function fetchCityWeather(cityName, request = fetch) {
  const city = AU_CITIES[cityName];
  if (!city) throw Object.assign(Error('Choose a supported Australian city.'), { status: 400 });
  const now = Date.now();
  const cached = cache.get(cityName);
  if (cached && now - cached.ts < CACHE_TTL_MS && request === fetch) {
    return cached.data;
  }
  const url = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    current: 'temperature_2m,apparent_temperature,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: city.timezone,
    forecast_days: '1',
  });
  let res;
  try {
    res = await request(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw Object.assign(Error('Live weather is unavailable offline or on this network.'), { status: 503 });
  }
  if (!res.ok) {
    throw Object.assign(Error('Live weather service did not return a forecast.'), { status: 503 });
  }
  const text = await res.text();
  if (text.length > 131072) {
    throw Object.assign(Error('Weather response exceeded size limit.'), { status: 502 });
  }
  const json = JSON.parse(text);
  const current = json?.current;
  const daily = json?.daily;
  if (!Number.isFinite(current?.temperature_2m)) {
    throw Object.assign(Error('Weather reading unavailable.'), { status: 502 });
  }
  const code = Number.isInteger(current.weather_code) ? current.weather_code : -1;
  const data = {
    city: cityName,
    state: city.state,
    timezone: city.timezone,
    temp: Math.round(current.temperature_2m * 10) / 10,
    feelsLike: Number.isFinite(current.apparent_temperature) ? Math.round(current.apparent_temperature * 10) / 10 : null,
    min: Number.isFinite(daily?.temperature_2m_min?.[0]) ? Math.round(daily.temperature_2m_min[0] * 10) / 10 : null,
    max: Number.isFinite(daily?.temperature_2m_max?.[0]) ? Math.round(daily.temperature_2m_max[0] * 10) / 10 : null,
    code,
    condition: WMO_LABELS[code] || 'Local conditions',
    fetchedAt: new Date().toISOString(),
    source: 'Open-Meteo · Australian forecast',
  };
  if (request === fetch) cache.set(cityName, { ts: now, data });
  return data;
}
