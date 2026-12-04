const API_KEY = '2bd30b6ea4e94a3caa962056260312';
const BASE_URL = 'https://api.weatherapi.com/v1/current.json';

function loadRecentCities() {
  try {
    const parsed = JSON.parse(localStorage.getItem('atmos_recent_cities') || '["Ranchi"]');
    return Array.isArray(parsed) && parsed.length ? parsed : ['Ranchi'];
  } catch {
    return ['Ranchi'];
  }
}

const state = {
  city: 'Ranchi',
  unit: 'C', // 'C' or 'F'
  data: null,
  recent: loadRecentCities()
};

const els = {
  searchForm: document.getElementById('searchForm'),
  cityInput: document.getElementById('cityInput'),
  clearBtn: document.getElementById('clearBtn'),
  geoBtn: document.getElementById('geoBtn'),
  unitC: document.getElementById('unitC'),
  unitF: document.getElementById('unitF'),
  cityPills: document.getElementById('cityPills'),
  errorBanner: document.getElementById('errorBanner'),
  errorMessage: document.getElementById('errorMessage'),
  retryBtn: document.getElementById('retryBtn'),
  dashboard: document.getElementById('dashboard'),
  refreshBtn: document.getElementById('refreshBtn'),

  countryText: document.getElementById('countryText'),
  cityName: document.getElementById('cityName'),
  regionText: document.getElementById('regionText'),
  dayNightBadge: document.getElementById('dayNightBadge'),
  localTime: document.getElementById('localTime'),
  conditionIcon: document.getElementById('conditionIcon'),
  tempValue: document.getElementById('tempValue'),
  tempUnit: document.getElementById('tempUnit'),
  conditionText: document.getElementById('conditionText'),
  feelsLike: document.getElementById('feelsLike'),
  heroHumidity: document.getElementById('heroHumidity'),
  heroWind: document.getElementById('heroWind'),
  lastUpdated: document.getElementById('lastUpdated'),

  windSpeed: document.getElementById('windSpeed'),
  windDir: document.getElementById('windDir'),
  windGust: document.getElementById('windGust'),
  humidityVal: document.getElementById('humidityVal'),
  humidityBar: document.getElementById('humidityBar'),
  humidityNote: document.getElementById('humidityNote'),
  uvVal: document.getElementById('uvVal'),
  uvLevel: document.getElementById('uvLevel'),
  uvMarker: document.getElementById('uvMarker'),
  uvNote: document.getElementById('uvNote'),
  pressureVal: document.getElementById('pressureVal'),
  pressureIn: document.getElementById('pressureIn'),
  visibilityVal: document.getElementById('visibilityVal'),
  visibilityNote: document.getElementById('visibilityNote'),
  cloudVal: document.getElementById('cloudVal'),
  precipVal: document.getElementById('precipVal'),
  aqiCard: document.getElementById('aqiCard'),
  aqiVal: document.getElementById('aqiVal'),
  aqiLabel: document.getElementById('aqiLabel'),
  pm25Val: document.getElementById('pm25Val'),
  coordsVal: document.getElementById('coordsVal'),
  timezoneVal: document.getElementById('timezoneVal'),
  recentSearches: document.getElementById('recentSearches')
};

async function fetchWeather(query) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) return;

  state.city = cleanQuery;
  setLoading(true);
  hideError();

  try {
    const url = `${BASE_URL}?key=${encodeURIComponent(API_KEY)}&q=${encodeURIComponent(cleanQuery)}&aqi=yes`;
    const response = await fetch(url);
    const payload = await response.json();

    if (!response.ok || payload.error) {
      throw new Error(payload?.error?.message || `Weather lookup failed (${response.status})`);
    }

    state.data = payload;
    renderWeather(payload);
    saveRecentCity(payload.location?.name || cleanQuery);
    updateActivePill(payload.location?.name || cleanQuery);
  } catch (err) {
    showError(err.message || 'Unable to connect to WeatherAPI. Please try again.');
  } finally {
    setLoading(false);
  }
}

function renderWeather(data) {
  const { location, current } = data;
  const isC = state.unit === 'C';

  // Location & Time
  els.countryText.textContent = location.country || 'Unknown';
  els.cityName.textContent = location.name || state.city;
  els.regionText.textContent = location.region
    ? `${location.region} • ${location.tz_id}`
    : location.tz_id || '';

  const isDay = current.is_day === 1;
  els.dayNightBadge.textContent = isDay ? 'Daytime' : 'Nighttime';
  els.dayNightBadge.classList.toggle('is-night', !isDay);
  els.localTime.textContent = formatLocalTime(location.localtime);

  // Condition Icon (upgrade 64x64 to 128x128 for sharper display, with fallback)
  const rawIcon = current.condition?.icon || '';
  const iconUrl = rawIcon.startsWith('//') ? `https:${rawIcon}` : rawIcon;
  els.conditionIcon.onerror = () => {
    if (els.conditionIcon.src !== iconUrl) {
      els.conditionIcon.src = iconUrl;
    }
  };
  els.conditionIcon.src = iconUrl.replace('/64x64/', '/128x128/');
  els.conditionIcon.alt = current.condition?.text || 'Weather icon';

  // Temperature & Highlights
  const temp = isC ? current.temp_c : current.temp_f;
  const feels = isC ? current.feelslike_c : current.feelslike_f;
  const wind = isC ? `${Math.round(current.wind_kph)} km/h` : `${Math.round(current.wind_mph)} mph`;
  const gust = isC ? `${Math.round(current.gust_kph)} km/h` : `${Math.round(current.gust_mph)} mph`;

  els.tempValue.textContent = Math.round(temp);
  els.tempUnit.textContent = `°${state.unit}`;
  els.conditionText.textContent = current.condition?.text || '--';
  els.feelsLike.textContent = `${Math.round(feels)}°${state.unit}`;
  els.heroHumidity.textContent = `${current.humidity}%`;
  els.heroWind.textContent = wind;
  els.lastUpdated.textContent = `Last updated: ${current.last_updated || '--'}`;

  // Detailed Metrics
  els.windSpeed.textContent = wind;
  els.windDir.textContent = `${current.wind_dir} (${current.wind_degree}°)`;
  els.windGust.textContent = `Gusts: ${gust}`;

  els.humidityVal.textContent = `${current.humidity}%`;
  els.humidityBar.style.width = `${Math.min(100, Math.max(0, current.humidity))}%`;
  els.humidityNote.textContent = describeHumidity(current.humidity);

  const uv = Number(current.uv ?? 0);
  const uvMeta = describeUV(uv);
  els.uvVal.textContent = uv;
  els.uvLevel.textContent = uvMeta.label;
  els.uvLevel.style.color = uvMeta.color;
  els.uvMarker.style.left = `${Math.min(100, (uv / 11) * 100)}%`;
  els.uvNote.textContent = uvMeta.advice;

  els.pressureVal.textContent = `${current.pressure_mb} mb`;
  els.pressureIn.textContent = `${current.pressure_in} inHg`;

  els.visibilityVal.textContent = isC ? `${current.vis_km} km` : `${current.vis_miles} mi`;
  els.visibilityNote.textContent = current.vis_km >= 10 ? 'Clear sightline' : 'Reduced visibility';

  els.cloudVal.textContent = `${current.cloud}%`;
  els.precipVal.textContent = isC
    ? `Precipitation: ${current.precip_mm} mm`
    : `Precipitation: ${current.precip_in} in`;

  // Air Quality (if included)
  const aqi = current.air_quality;
  if (aqi && aqi['us-epa-index']) {
    els.aqiCard.hidden = false;
    const epaIndex = aqi['us-epa-index'];
    const epaMeta = describeAQI(epaIndex);
    els.aqiVal.textContent = epaIndex;
    els.aqiLabel.textContent = epaMeta.label;
    els.aqiLabel.style.color = epaMeta.color;
    els.pm25Val.textContent = aqi.pm2_5 !== undefined ? `PM2.5: ${aqi.pm2_5.toFixed(1)} µg/m³` : 'Air quality nominal';
  } else {
    els.aqiCard.hidden = true;
  }

  // Location Metadata
  els.coordsVal.textContent = `${Number(location.lat).toFixed(2)}°, ${Number(location.lon).toFixed(2)}°`;
  els.timezoneVal.textContent = `Timezone: ${location.tz_id || '--'}`;

  applyAtmosphericTheme(current.condition?.text || '', isDay);
}

function applyAtmosphericTheme(conditionText, isDay) {
  const text = conditionText.toLowerCase();
  const body = document.body;
  body.classList.remove(
    'theme-day-clear',
    'theme-night-clear',
    'theme-cloudy',
    'theme-rain',
    'theme-storm',
    'theme-snow'
  );

  if (text.includes('thunder') || text.includes('storm')) {
    body.classList.add('theme-storm');
  } else if (text.includes('snow') || text.includes('sleet') || text.includes('blizzard') || text.includes('ice')) {
    body.classList.add('theme-snow');
  } else if (text.includes('rain') || text.includes('drizzle') || text.includes('shower')) {
    body.classList.add('theme-rain');
  } else if (text.includes('cloud') || text.includes('overcast') || text.includes('mist') || text.includes('fog')) {
    body.classList.add('theme-cloudy');
  } else {
    body.classList.add(isDay ? 'theme-day-clear' : 'theme-night-clear');
  }
}

function formatLocalTime(localtimeStr) {
  if (!localtimeStr) return '--';
  const parsed = new Date(localtimeStr.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return localtimeStr;
  return parsed.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function describeHumidity(humidity) {
  if (humidity < 30) return 'Dry air — stay hydrated';
  if (humidity <= 60) return 'Comfortable humidity';
  if (humidity <= 80) return 'Slightly humid';
  return 'High humidity — muggy air';
}

function describeUV(uv) {
  if (uv <= 2) return { label: 'Low', color: '#34d399', advice: 'Minimal sun protection needed' };
  if (uv <= 5) return { label: 'Moderate', color: '#fbbf24', advice: 'Wear sunglasses outdoors' };
  if (uv <= 7) return { label: 'High', color: '#fb923c', advice: 'Use SPF 30+ sunscreen' };
  if (uv <= 10) return { label: 'Very High', color: '#f87171', advice: 'Seek shade during midday' };
  return { label: 'Extreme', color: '#e879f9', advice: 'Avoid direct sun exposure' };
}

function describeAQI(index) {
  const map = {
    1: { label: 'Good', color: '#34d399' },
    2: { label: 'Moderate', color: '#fbbf24' },
    3: { label: 'Sensitive', color: '#fb923c' },
    4: { label: 'Unhealthy', color: '#f87171' },
    5: { label: 'Very Unhealthy', color: '#c084fc' },
    6: { label: 'Hazardous', color: '#fb7185' }
  };
  return map[index] || { label: 'Unknown', color: '#cbd5e1' };
}

function saveRecentCity(city) {
  const normalized = city.trim();
  if (!normalized) return;
  state.recent = [
    normalized,
    ...state.recent.filter((item) => item.toLowerCase() !== normalized.toLowerCase())
  ].slice(0, 5);
  try {
    localStorage.setItem('atmos_recent_cities', JSON.stringify(state.recent));
  } catch {
    // Ignore storage errors in restricted contexts
  }
  els.recentSearches.textContent = state.recent.join(', ');
}

function updateActivePill(cityName) {
  const pills = els.cityPills.querySelectorAll('.city-pill');
  pills.forEach((pill) => {
    const match = pill.dataset.city.toLowerCase() === cityName.toLowerCase();
    pill.classList.toggle('active', match);
  });
}

function setLoading(isLoading) {
  els.dashboard.classList.toggle('is-loading', isLoading);
}

function showError(message) {
  els.errorMessage.textContent = message;
  els.errorBanner.hidden = false;
}

function hideError() {
  els.errorBanner.hidden = true;
}

// Event Listeners
els.searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = els.cityInput.value.trim();
  if (value) {
    fetchWeather(value);
  }
});

els.cityInput.addEventListener('input', () => {
  els.clearBtn.hidden = els.cityInput.value.length === 0;
});

els.clearBtn.addEventListener('click', () => {
  els.cityInput.value = '';
  els.clearBtn.hidden = true;
  els.cityInput.focus();
});

els.cityPills.addEventListener('click', (e) => {
  const pill = e.target.closest('.city-pill');
  if (!pill) return;
  const city = pill.dataset.city;
  els.cityInput.value = city;
  els.clearBtn.hidden = false;
  fetchWeather(city);
});

els.unitC.addEventListener('click', () => setUnit('C'));
els.unitF.addEventListener('click', () => setUnit('F'));

function setUnit(unit) {
  if (state.unit === unit) return;
  state.unit = unit;
  els.unitC.classList.toggle('active', unit === 'C');
  els.unitF.classList.toggle('active', unit === 'F');
  if (state.data) {
    renderWeather(state.data);
  }
}

els.geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    return;
  }
  setLoading(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const coords = `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`;
      fetchWeather(coords);
    },
    () => {
      setLoading(false);
      showError('Location access denied. Search for a city manually.');
    }
  );
});

els.refreshBtn.addEventListener('click', () => fetchWeather(state.city));
els.retryBtn.addEventListener('click', () => fetchWeather(state.city));

// Initial Load
els.recentSearches.textContent = state.recent.join(', ');
fetchWeather('Ranchi');
