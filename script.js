const API_KEY = '2bd30b6ea4e94a3caa962056260312';
const BASE_URL = 'https://api.weatherapi.com/v1/forecast.json';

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
  unit: 'C',
  chartMode: 'hourly', // 'hourly' | 'daily'
  data: null,
  recent: loadRecentCities()
};

const els = {
  brandBtn: document.getElementById('brandBtn'),
  locationPillBtn: document.getElementById('locationPillBtn'),
  headerCity: document.getElementById('headerCity'),
  searchToggleBtn: document.getElementById('searchToggleBtn'),
  searchDrawer: document.getElementById('searchDrawer'),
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

  greetingText: document.getElementById('greetingText'),
  cityName: document.getElementById('cityName'),
  quoteText: document.getElementById('quoteText'),
  heroTempBlock: document.getElementById('heroTempBlock'),
  tempValue: document.getElementById('tempValue'),
  tempUnit: document.getElementById('tempUnit'),
  conditionText: document.getElementById('conditionText'),
  feelsLike: document.getElementById('feelsLike'),
  highTemp: document.getElementById('highTemp'),
  lowTemp: document.getElementById('lowTemp'),
  conditionIcon: document.getElementById('conditionIcon'),
  insightPill: document.getElementById('insightPill'),
  insightText: document.getElementById('insightText'),
  localTime: document.getElementById('localTime'),
  lastUpdated: document.getElementById('lastUpdated'),

  humidityVal: document.getElementById('humidityVal'),
  windSpeed: document.getElementById('windSpeed'),
  pressureVal: document.getElementById('pressureVal'),
  visibilityVal: document.getElementById('visibilityVal'),

  hourlyStrip: document.getElementById('hourlyStrip'),
  chartHourlyBtn: document.getElementById('chartHourlyBtn'),
  chartDailyBtn: document.getElementById('chartDailyBtn'),
  tempChartSvg: document.getElementById('tempChartSvg'),
  dailyGrid: document.getElementById('dailyGrid'),
  seeAllBtn: document.getElementById('seeAllBtn'),

  uvVal: document.getElementById('uvVal'),
  uvLevel: document.getElementById('uvLevel'),
  cloudVal: document.getElementById('cloudVal'),
  precipVal: document.getElementById('precipVal'),
  aqiCard: document.getElementById('aqiCard'),
  aqiVal: document.getElementById('aqiVal'),
  aqiLabel: document.getElementById('aqiLabel'),
  coordsVal: document.getElementById('coordsVal'),
  timezoneVal: document.getElementById('timezoneVal'),
  recentSearches: document.getElementById('recentSearches'),

  metricModal: document.getElementById('metricModal'),
  modalClose: document.getElementById('modalClose'),
  modalTitle: document.getElementById('modalTitle'),
  modalPrimary: document.getElementById('modalPrimary'),
  modalDetails: document.getElementById('modalDetails'),
  modalNote: document.getElementById('modalNote')
};

async function fetchWeather(query) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) return;

  state.city = cleanQuery;
  setLoading(true);
  hideError();

  try {
    const url = `${BASE_URL}?key=${encodeURIComponent(API_KEY)}&q=${encodeURIComponent(cleanQuery)}&days=7&aqi=yes&alerts=yes`;
    const response = await fetch(url);
    const payload = await response.json();

    if (!response.ok || payload.error) {
      throw new Error(payload.error?.message || `Unable to load weather (${response.status})`);
    }

    state.data = payload;
    renderWeather(payload);
    saveRecentCity(payload.location?.name || cleanQuery);
    updateActivePill(payload.location?.name || cleanQuery);
  } catch (err) {
    showError(err.message || 'Network error while fetching weather.');
  } finally {
    setLoading(false);
  }
}

function fixIcon(raw) {
  if (!raw) return '';
  return raw.startsWith('//') ? `https:${raw}` : raw;
}

function getGreeting(localtime) {
  const hour = localtime ? Number(localtime.split(' ')[1]?.split(':')[0] ?? 18) : new Date().getHours();
  if (hour < 12) return 'Good Morning,';
  if (hour < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getAtmosphericQuote(conditionText) {
  const t = (conditionText || '').toLowerCase();
  if (t.includes('rain') || t.includes('drizzle') || t.includes('storm')) {
    return '“Every storm runs out of rain.”';
  }
  if (t.includes('cloud') || t.includes('overcast') || t.includes('mist') || t.includes('fog')) {
    return '“Behind every cloud, the sky stays luminous.”';
  }
  if (t.includes('snow') || t.includes('ice')) {
    return '“Silence falls softly when the winter sky opens.”';
  }
  return '“Clear skies invite calm horizons.”';
}

function renderWeather(data) {
  const { location, current, forecast } = data;
  const isC = state.unit === 'C';
  const days = forecast?.forecastday || [];
  const today = days[0]?.day || {};

  // Header & Hero
  els.headerCity.textContent = location.name || state.city;
  els.greetingText.textContent = getGreeting(location.localtime);
  els.cityName.textContent = location.name || state.city;
  els.quoteText.textContent = getAtmosphericQuote(current.condition?.text);

  const temp = isC ? current.temp_c : current.temp_f;
  const feels = isC ? current.feelslike_c : current.feelslike_f;
  const hi = isC ? (today.maxtemp_c ?? temp) : (today.maxtemp_f ?? temp);
  const lo = isC ? (today.mintemp_c ?? temp) : (today.mintemp_f ?? temp);

  els.tempValue.textContent = Math.round(temp);
  els.tempUnit.textContent = `°${state.unit}`;
  els.conditionText.textContent = current.condition?.text || '--';
  els.feelsLike.textContent = `${Math.round(feels)}°${state.unit}`;
  els.highTemp.textContent = `${Math.round(hi)}°`;
  els.lowTemp.textContent = `${Math.round(lo)}°`;

  const iconUrl = fixIcon(current.condition?.icon);
  els.conditionIcon.src = iconUrl.replace('/64x64/', '/128x128/');
  els.conditionIcon.onerror = () => {
    if (els.conditionIcon.src !== iconUrl) els.conditionIcon.src = iconUrl;
  };
  els.conditionIcon.alt = current.condition?.text || 'Weather icon';

  const rainChance = today.daily_chance_of_rain ?? 0;
  els.insightText.textContent = rainChance >= 40
    ? `Rain chance is ${rainChance}% today. Expect ${current.condition?.text?.toLowerCase() || 'shifting skies'}.`
    : `${current.condition?.text || 'Clear conditions'} with ${current.humidity}% humidity right now.`;

  els.localTime.textContent = formatLocalTime(location.localtime);
  els.lastUpdated.textContent = `Last updated: ${current.last_updated || '--'}`;

  // 4-Column Quick Metrics
  els.humidityVal.textContent = `${current.humidity}%`;
  els.windSpeed.textContent = isC ? `${Math.round(current.wind_kph)} km/h` : `${Math.round(current.wind_mph)} mph`;
  els.pressureVal.textContent = `${Math.round(current.pressure_mb)} hPa`;
  els.visibilityVal.textContent = isC ? `${current.vis_km} km` : `${current.vis_miles} mi`;

  // Secondary Metrics
  const uv = Number(current.uv ?? 0);
  const uvMeta = describeUV(uv);
  els.uvVal.textContent = uv;
  els.uvLevel.textContent = uvMeta.label;
  els.uvLevel.style.color = uvMeta.color;

  els.cloudVal.textContent = `${current.cloud}%`;
  els.precipVal.textContent = isC ? `${current.precip_mm} mm` : `${current.precip_in} in`;

  const aqi = current.air_quality;
  if (aqi && aqi['us-epa-index']) {
    els.aqiCard.hidden = false;
    const epaMeta = describeAQI(aqi['us-epa-index']);
    els.aqiVal.textContent = aqi['us-epa-index'];
    els.aqiLabel.textContent = epaMeta.label;
    els.aqiLabel.style.color = epaMeta.color;
  } else {
    els.aqiCard.hidden = true;
  }

  els.coordsVal.textContent = `${Number(location.lat).toFixed(2)}°, ${Number(location.lon).toFixed(2)}°`;
  els.timezoneVal.textContent = location.tz_id || '--';

  renderHourlyStrip(data);
  renderTemperatureChart(data);
  renderDailyForecast(data);
}

function getUpcomingHours(data) {
  const days = data.forecast?.forecastday || [];
  const allHours = days.flatMap((d) => d.hour || []);
  const currentEpoch = data.location?.localtime_epoch || Math.floor(Date.now() / 1000);
  const upcoming = allHours.filter((h) => h.time_epoch >= currentEpoch - 1800);
  return (upcoming.length ? upcoming : allHours).slice(0, 7);
}

function renderHourlyStrip(data) {
  const isC = state.unit === 'C';
  const hours = getUpcomingHours(data);
  els.hourlyStrip.innerHTML = '';

  hours.forEach((h, idx) => {
    const card = document.createElement('div');
    card.className = idx === 0 ? 'hour-item is-now' : 'hour-item';
    card.dataset.hourIdx = String(idx);
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `View ${idx === 0 ? 'current' : formatHourLabel(h.time)} forecast`);

    const timeEl = document.createElement('span');
    timeEl.className = 'hour-time';
    timeEl.textContent = idx === 0 ? 'Now' : formatHourLabel(h.time);

    const img = document.createElement('img');
    img.src = fixIcon(h.condition?.icon);
    img.alt = h.condition?.text || 'Hourly weather';

    const tempEl = document.createElement('span');
    tempEl.className = 'hour-temp';
    tempEl.textContent = `${Math.round(isC ? h.temp_c : h.temp_f)}°`;

    card.append(timeEl, img, tempEl);
    els.hourlyStrip.appendChild(card);
  });
}

function renderTemperatureChart(data) {
  const isC = state.unit === 'C';
  let points = [];

  if (state.chartMode === 'hourly') {
    const hours = getUpcomingHours(data);
    points = hours.map((h, i) => ({
      label: i === 0 ? 'Now' : formatHourLabel(h.time),
      temp: Math.round(isC ? h.temp_c : h.temp_f)
    }));
  } else {
    const days = data.forecast?.forecastday || [];
    points = days.slice(0, 7).map((d, i) => ({
      label: i === 0 ? 'Today' : formatDayShort(d.date),
      temp: Math.round(isC ? d.day.maxtemp_c : d.day.maxtemp_f)
    }));
  }

  if (!points.length) return;

  const W = 680;
  const H = 175;
  const padX = 36;
  const topY = 38;
  const botY = 136;

  const temps = points.map((p) => p.temp);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const span = Math.max(1, maxT - minT);

  const coords = points.map((p, i) => {
    const x = padX + (i * (W - padX * 2)) / Math.max(1, points.length - 1);
    const y = botY - ((p.temp - minT) / span) * (botY - topY);
    return { x, y, ...p };
  });

  // Smooth cubic bezier path
  let lineD = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const curr = coords[i];
    const next = coords[i + 1];
    const cx = (curr.x + next.x) / 2;
    lineD += ` C ${cx} ${curr.y}, ${cx} ${next.y}, ${next.x} ${next.y}`;
  }
  const areaD = `${lineD} L ${coords[coords.length - 1].x} ${H - 22} L ${coords[0].x} ${H - 22} Z`;

  const dotsSvg = coords.map((c, idx) => `
    <g class="chart-point" data-chart-idx="${idx}" role="button" tabindex="0" aria-label="View forecast for ${c.label}">
      <line x1="${c.x}" y1="${c.y}" x2="${c.x}" y2="${H - 26}" stroke="rgba(125,211,252,0.16)" stroke-dasharray="3 4" />
      <circle cx="${c.x}" cy="${c.y}" r="14" fill="transparent" />
      <circle cx="${c.x}" cy="${c.y}" r="4.5" fill="#ffffff" stroke="#38bdf8" stroke-width="2" />
      <text x="${c.x}" y="${c.y - 12}" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="600">${c.temp}°</text>
      <text x="${c.x}" y="${H - 6}" text-anchor="middle" fill="rgba(226,232,240,0.72)" font-size="11.5">${c.label}</text>
    </g>
  `).join('');

  els.tempChartSvg.innerHTML = `
    <defs>
      <linearGradient id="eclipseAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(56, 189, 248, 0.35)" />
        <stop offset="100%" stop-color="rgba(56, 189, 248, 0)" />
      </linearGradient>
    </defs>
    <path d="${areaD}" fill="url(#eclipseAreaGrad)" />
    <path d="${lineD}" fill="none" stroke="#bae6fd" stroke-width="2.6" stroke-linecap="round" />
    ${dotsSvg}
  `;
}

function renderDailyForecast(data) {
  const isC = state.unit === 'C';
  const days = data.forecast?.forecastday || [];
  els.dailyGrid.innerHTML = '';

  days.slice(0, 7).forEach((d, idx) => {
    const card = document.createElement('div');
    card.className = 'day-card';
    card.dataset.dayIdx = String(idx);
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `View ${idx === 0 ? 'Today' : formatDayShort(d.date)} forecast`);

    const nameEl = document.createElement('span');
    nameEl.className = 'day-name';
    nameEl.textContent = idx === 0 ? 'Today' : formatDayShort(d.date);

    const dateEl = document.createElement('span');
    dateEl.className = 'day-date';
    dateEl.textContent = formatMonthDay(d.date);

    const img = document.createElement('img');
    img.src = fixIcon(d.day?.condition?.icon);
    img.alt = d.day?.condition?.text || 'Daily weather';

    const hiEl = document.createElement('span');
    hiEl.className = 'day-hi';
    hiEl.textContent = `${Math.round(isC ? d.day.maxtemp_c : d.day.maxtemp_f)}°`;

    const loEl = document.createElement('span');
    loEl.className = 'day-lo';
    loEl.textContent = `${Math.round(isC ? d.day.mintemp_c : d.day.mintemp_f)}°`;

    card.append(nameEl, dateEl, img, hiEl, loEl);
    els.dailyGrid.appendChild(card);
  });
}

function formatHourLabel(timeStr) {
  const parsed = new Date(timeStr.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return timeStr.split(' ')[1] || timeStr;
  return parsed.toLocaleTimeString(undefined, { hour: 'numeric' });
}

function formatDayShort(dateStr) {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, { weekday: 'short' });
}

function formatMonthDay(dateStr) {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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

function renderRecentCities() {
  els.recentSearches.innerHTML = '';
  state.recent.forEach((city) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-city-link';
    btn.dataset.recentCity = city;
    btn.textContent = city;
    els.recentSearches.appendChild(btn);
  });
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
    // Ignore storage errors
  }
  renderRecentCities();
}

function updateActivePill(cityName) {
  els.cityPills.querySelectorAll('.city-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.city.toLowerCase() === cityName.toLowerCase());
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

// Search & Controls
function toggleSearchDrawer(forceOpen) {
  const next = typeof forceOpen === 'boolean' ? !forceOpen : !els.searchDrawer.hidden;
  els.searchDrawer.hidden = next;
  if (!next) els.cityInput.focus();
}

els.locationPillBtn.addEventListener('click', () => toggleSearchDrawer());
els.searchToggleBtn.addEventListener('click', () => toggleSearchDrawer());

els.searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = els.cityInput.value.trim();
  if (value) {
    fetchWeather(value);
    els.searchDrawer.hidden = true;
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
  els.searchDrawer.hidden = true;
});

els.unitC.addEventListener('click', () => setUnit('C'));
els.unitF.addEventListener('click', () => setUnit('F'));

function setUnit(unit) {
  if (state.unit === unit) return;
  state.unit = unit;
  els.unitC.classList.toggle('active', unit === 'C');
  els.unitF.classList.toggle('active', unit === 'F');
  if (state.data) renderWeather(state.data);
}

els.chartHourlyBtn.addEventListener('click', () => {
  state.chartMode = 'hourly';
  els.chartHourlyBtn.classList.add('active');
  els.chartDailyBtn.classList.remove('active');
  if (state.data) renderTemperatureChart(state.data);
});

els.chartDailyBtn.addEventListener('click', () => {
  state.chartMode = 'daily';
  els.chartDailyBtn.classList.add('active');
  els.chartHourlyBtn.classList.remove('active');
  if (state.data) renderTemperatureChart(state.data);
});

els.geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    return;
  }
  setLoading(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => fetchWeather(`${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`),
    () => {
      setLoading(false);
      showError('Location access denied. Search for a city manually.');
    }
  );
});

els.refreshBtn.addEventListener('click', () => fetchWeather(state.city));
els.retryBtn.addEventListener('click', () => fetchWeather(state.city));

// Metric Detail Modal
function getMetricModalData(metricKey, data) {
  const { location, current } = data;
  const isC = state.unit === 'C';

  switch (metricKey) {
    case 'wind':
      return {
        title: 'Wind & Gusts',
        primary: isC ? `${current.wind_kph} km/h` : `${current.wind_mph} mph`,
        details: [
          { label: 'Direction', value: `${current.wind_dir} (${current.wind_degree}°)` },
          { label: 'Peak Gusts', value: isC ? `${current.gust_kph} km/h` : `${current.gust_mph} mph` },
          { label: 'Wind Chill', value: isC ? `${current.windchill_c ?? current.feelslike_c}°C` : `${current.windchill_f ?? current.feelslike_f}°F` },
          { label: 'Alternate Unit', value: isC ? `${current.wind_mph} mph` : `${current.wind_kph} km/h` }
        ],
        note: current.wind_kph >= 30 ? 'Breezy conditions — secure loose outdoor items.' : 'Light to moderate wind conditions.'
      };
    case 'humidity':
      return {
        title: 'Humidity',
        primary: `${current.humidity}%`,
        details: [
          { label: 'Dew Point', value: isC ? `${current.dewpoint_c ?? '--'}°C` : `${current.dewpoint_f ?? '--'}°F` },
          { label: 'Feels Like', value: isC ? `${current.feelslike_c}°C` : `${current.feelslike_f}°F` },
          { label: 'Cloud Cover', value: `${current.cloud}%` },
          { label: 'Condition', value: current.condition?.text || '--' }
        ],
        note: describeHumidity(current.humidity)
      };
    case 'uv': {
      const uv = Number(current.uv ?? 0);
      const uvMeta = describeUV(uv);
      return {
        title: 'UV Index',
        primary: `${uv} • ${uvMeta.label}`,
        details: [
          { label: 'Risk Level', value: uvMeta.label },
          { label: 'Time of Day', value: current.is_day === 1 ? 'Daytime' : 'Nighttime' },
          { label: 'Cloud Cover', value: `${current.cloud}%` },
          { label: 'Visibility', value: isC ? `${current.vis_km} km` : `${current.vis_miles} mi` }
        ],
        note: uvMeta.advice
      };
    }
    case 'pressure':
      return {
        title: 'Air Pressure',
        primary: `${current.pressure_mb} hPa`,
        details: [
          { label: 'Inches (inHg)', value: `${current.pressure_in} inHg` },
          { label: 'Humidity', value: `${current.humidity}%` },
          { label: 'Wind Speed', value: isC ? `${current.wind_kph} km/h` : `${current.wind_mph} mph` },
          { label: 'Cloud Cover', value: `${current.cloud}%` }
        ],
        note: current.pressure_mb >= 1020
          ? 'High pressure — typically associated with calm, clear weather.'
          : current.pressure_mb <= 1005
            ? 'Low pressure — may bring clouds, wind, or precipitation.'
            : 'Normal sea-level atmospheric pressure.'
      };
    case 'visibility':
      return {
        title: 'Visibility',
        primary: isC ? `${current.vis_km} km` : `${current.vis_miles} mi`,
        details: [
          { label: 'Kilometers', value: `${current.vis_km} km` },
          { label: 'Miles', value: `${current.vis_miles} mi` },
          { label: 'Cloud Cover', value: `${current.cloud}%` },
          { label: 'Condition', value: current.condition?.text || '--' }
        ],
        note: current.vis_km >= 10 ? 'Clear sightline with minimal atmospheric haze.' : 'Reduced visibility — take extra care outdoors.'
      };
    case 'clouds':
      return {
        title: 'Clouds & Rain',
        primary: `${current.cloud}%`,
        details: [
          { label: 'Precipitation (mm)', value: `${current.precip_mm} mm` },
          { label: 'Precipitation (in)', value: `${current.precip_in} in` },
          { label: 'Humidity', value: `${current.humidity}%` },
          { label: 'Condition', value: current.condition?.text || '--' }
        ],
        note: current.precip_mm > 0 ? 'Active precipitation detected in the area.' : 'No measurable precipitation recorded right now.'
      };
    case 'aqi': {
      const aqi = current.air_quality || {};
      const epaIndex = aqi['us-epa-index'] || '--';
      const epaMeta = describeAQI(epaIndex);
      return {
        title: 'Air Quality (US EPA)',
        primary: `${epaIndex} • ${epaMeta.label}`,
        details: [
          { label: 'PM2.5', value: aqi.pm2_5 !== undefined ? `${aqi.pm2_5.toFixed(1)} µg/m³` : '--' },
          { label: 'PM10', value: aqi.pm10 !== undefined ? `${aqi.pm10.toFixed(1)} µg/m³` : '--' },
          { label: 'Ozone (O₃)', value: aqi.o3 !== undefined ? `${aqi.o3.toFixed(1)} µg/m³` : '--' },
          { label: 'NO₂', value: aqi.no2 !== undefined ? `${aqi.no2.toFixed(1)} µg/m³` : '--' }
        ],
        note: `Air quality rating: ${epaMeta.label}.`
      };
    }
    case 'location':
      return {
        title: 'Location Details',
        primary: location.name || state.city,
        details: [
          { label: 'Region', value: location.region || '--' },
          { label: 'Country', value: location.country || '--' },
          { label: 'Coordinates', value: `${Number(location.lat).toFixed(2)}°, ${Number(location.lon).toFixed(2)}°` },
          { label: 'Timezone', value: location.tz_id || '--' }
        ],
        note: `Local time: ${formatLocalTime(location.localtime)}`
      };
    default:
      return null;
  }
}

function openCustomModal(info) {
  if (!info) return;
  els.modalTitle.textContent = info.title;
  els.modalPrimary.textContent = info.primary;
  els.modalNote.textContent = info.note;

  els.modalDetails.innerHTML = '';
  info.details.forEach((item) => {
    const box = document.createElement('div');
    box.className = 'modal-detail-item';
    box.innerHTML = `<span class="modal-detail-label"></span><span class="modal-detail-value"></span>`;
    box.querySelector('.modal-detail-label').textContent = item.label;
    box.querySelector('.modal-detail-value').textContent = item.value;
    els.modalDetails.appendChild(box);
  });

  els.metricModal.hidden = false;
  els.modalClose.focus();
}

function openMetricModal(metricKey) {
  if (!state.data) return;
  openCustomModal(getMetricModalData(metricKey, state.data));
}

function openHourModal(hourIdx) {
  if (!state.data) return;
  const hours = getUpcomingHours(state.data);
  const h = hours[hourIdx];
  if (!h) return;
  const isC = state.unit === 'C';
  openCustomModal({
    title: hourIdx === 0 ? 'Current Hour Forecast' : `${formatHourLabel(h.time)} Forecast`,
    primary: `${Math.round(isC ? h.temp_c : h.temp_f)}°${state.unit}`,
    details: [
      { label: 'Condition', value: h.condition?.text || '--' },
      { label: 'Feels Like', value: `${Math.round(isC ? h.feelslike_c : h.feelslike_f)}°${state.unit}` },
      { label: 'Rain Chance', value: `${h.chance_of_rain ?? 0}%` },
      { label: 'Wind', value: isC ? `${Math.round(h.wind_kph)} km/h` : `${Math.round(h.wind_mph)} mph` }
    ],
    note: `Humidity: ${h.humidity}% • Cloud cover: ${h.cloud}%`
  });
}

function openDayModal(dayIdx) {
  if (!state.data) return;
  const days = state.data.forecast?.forecastday || [];
  const d = days[dayIdx];
  if (!d) return;
  const isC = state.unit === 'C';
  const day = d.day || {};
  const astro = d.astro || {};
  openCustomModal({
    title: `${dayIdx === 0 ? 'Today' : formatDayShort(d.date)} • ${formatMonthDay(d.date)}`,
    primary: `${Math.round(isC ? day.maxtemp_c : day.maxtemp_f)}° / ${Math.round(isC ? day.mintemp_c : day.mintemp_f)}°${state.unit}`,
    details: [
      { label: 'Condition', value: day.condition?.text || '--' },
      { label: 'Rain Chance', value: `${day.daily_chance_of_rain ?? 0}%` },
      { label: 'Max Wind', value: isC ? `${Math.round(day.maxwind_kph)} km/h` : `${Math.round(day.maxwind_mph)} mph` },
      { label: 'Sunrise / Sunset', value: `${astro.sunrise || '--'} / ${astro.sunset || '--'}` }
    ],
    note: `Average humidity: ${day.avghumidity ?? '--'}% • UV Index: ${day.uv ?? '--'}`
  });
}

function openTodayOverviewModal() {
  if (!state.data) return;
  const { location, current, forecast } = state.data;
  const today = forecast?.forecastday?.[0] || {};
  const astro = today.astro || {};
  const isC = state.unit === 'C';
  openCustomModal({
    title: `${location.name} • Today's Overview`,
    primary: `${Math.round(isC ? current.temp_c : current.temp_f)}°${state.unit}`,
    details: [
      { label: 'Condition', value: current.condition?.text || '--' },
      { label: 'Feels Like', value: `${Math.round(isC ? current.feelslike_c : current.feelslike_f)}°${state.unit}` },
      { label: 'Sunrise', value: astro.sunrise || '--' },
      { label: 'Sunset', value: astro.sunset || '--' }
    ],
    note: `${location.region ? `${location.region}, ` : ''}${location.country} • Local time: ${formatLocalTime(location.localtime)}`
  });
}

function closeMetricModal() {
  els.metricModal.hidden = true;
}

document.addEventListener('click', (e) => {
  const card = e.target.closest('.metric-card[data-metric]');
  if (card) {
    openMetricModal(card.dataset.metric);
    return;
  }

  const hourCard = e.target.closest('.hour-item[data-hour-idx]');
  if (hourCard) {
    els.hourlyStrip.querySelectorAll('.hour-item').forEach((el) => el.classList.remove('is-now'));
    hourCard.classList.add('is-now');
    openHourModal(Number(hourCard.dataset.hourIdx));
    return;
  }

  const dayCard = e.target.closest('.day-card[data-day-idx]');
  if (dayCard) {
    openDayModal(Number(dayCard.dataset.dayIdx));
    return;
  }

  const chartPt = e.target.closest('.chart-point[data-chart-idx]');
  if (chartPt) {
    const idx = Number(chartPt.dataset.chartIdx);
    if (state.chartMode === 'hourly') openHourModal(idx);
    else openDayModal(idx);
    return;
  }

  const recentBtn = e.target.closest('.recent-city-link[data-recent-city]');
  if (recentBtn) {
    fetchWeather(recentBtn.dataset.recentCity);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const navBtn = e.target.closest('.nav-item[data-nav]');
  if (navBtn) {
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
    navBtn.classList.add('active');
    const target = navBtn.dataset.nav;
    if (target === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (target === 'map') {
      openMetricModal('location');
    } else if (target === 'radar') {
      openMetricModal('clouds');
    } else if (target === 'news') {
      openMetricModal('aqi');
    } else if (target === 'settings') {
      toggleSearchDrawer(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (e.target.classList?.contains('metric-card')) {
      e.preventDefault();
      openMetricModal(e.target.dataset.metric);
    } else if (e.target.classList?.contains('hour-item')) {
      e.preventDefault();
      openHourModal(Number(e.target.dataset.hourIdx));
    } else if (e.target.classList?.contains('day-card')) {
      e.preventDefault();
      openDayModal(Number(e.target.dataset.dayIdx));
    } else if (e.target.classList?.contains('chart-point')) {
      e.preventDefault();
      const idx = Number(e.target.dataset.chartIdx);
      if (state.chartMode === 'hourly') openHourModal(idx);
      else openDayModal(idx);
    } else if (e.target === els.cityName) {
      e.preventDefault();
      toggleSearchDrawer(true);
    } else if (e.target === els.heroTempBlock) {
      e.preventDefault();
      openTodayOverviewModal();
    }
  }
  if (e.key === 'Escape' && !els.metricModal.hidden) {
    closeMetricModal();
  }
});

els.brandBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
els.cityName.addEventListener('click', () => toggleSearchDrawer(true));
els.heroTempBlock.addEventListener('click', openTodayOverviewModal);

els.insightPill.addEventListener('click', () => openMetricModal('clouds'));
els.seeAllBtn.addEventListener('click', () => {
  openDayModal(0);
});

els.modalClose.addEventListener('click', closeMetricModal);
els.metricModal.addEventListener('click', (e) => {
  if (e.target === els.metricModal) closeMetricModal();
});

// Initial Load
renderRecentCities();
fetchWeather('Ranchi');
