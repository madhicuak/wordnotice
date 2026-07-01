/**
 * World Pulse Dashboard — Frontend App
 * Consumes all 4 backend API endpoints.
 */

// === STATE ===
let currentCity = 'Mexico City';
let currentCountry = 'Mexico';
let currentAudio = null;
let currentPlayBtn = null;

// === DOM HELPERS ===
const $ = id => document.getElementById(id);
const show = el => { el.hidden = false; };
const hide = el => { el.hidden = true; };

function setApiStatus(api, status) {
  const pill = document.querySelector(`.api-pill[data-api="${api}"]`);
  if (!pill) return;
  pill.classList.remove('active', 'error');
  if (status === 'ok') pill.classList.add('active');
  if (status === 'error') pill.classList.add('error');
}

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function formatNumber(n) {
  if (!n && n !== 0) return 'N/A';
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toLocaleString();
}

function timeSince(isoDate) {
  const seconds = Math.floor((Date.now() - new Date(isoDate)) / 1000);
  if (seconds < 60) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// === CLOCK ===
function updateClock() {
  $('currentTime').textContent = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
}
setInterval(updateClock, 1000);
updateClock();

// === WEATHER (Geolocation API) ===
async function loadWeather(city) {
  const card = $('weatherCard');
  const loading = card.querySelector('.card-loading');
  const content = card.querySelector('.weather-content');
  show(loading); hide(content);
  setApiStatus('geo', '');

  try {
    const res = await fetch(`/api/geo/weather?city=${encodeURIComponent(city)}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    const { city: cityData, weather } = json.data;
    const c = weather.current;

    $('weatherIcon').textContent = c.icon;
    $('weatherTemp').textContent = Math.round(c.temperature);
    $('weatherFeels').textContent = Math.round(c.feelsLike);
    $('weatherDesc').textContent = c.description;
    $('weatherCity').textContent = `${cityData.name}, ${cityData.country}`;
    $('weatherHumidity').textContent = c.humidity;
    $('weatherWind').textContent = Math.round(c.windSpeed);
    $('weatherUV').textContent = c.uvIndex ?? 'N/A';

    const forecastEl = $('forecast');
    forecastEl.innerHTML = weather.daily.slice(0, 5).map(day => {
      const d = new Date(day.date);
      const dow = d.toLocaleDateString('en-US', { weekday: 'short' });
      return `<div class="forecast-day">
        <div class="forecast-dow">${dow}</div>
        <div class="forecast-icon">${day.icon}</div>
        <div class="forecast-temp">${Math.round(day.maxTemp)}°</div>
        <div class="forecast-min">${Math.round(day.minTemp)}°</div>
      </div>`;
    }).join('');

    hide(loading); show(content);
    setApiStatus('geo', 'ok');
  } catch (err) {
    loading.innerHTML = `<span style="color:var(--accent-2)">⚠ ${err.message}</span>`;
    setApiStatus('geo', 'error');
  }
}

// === COUNTRY + WORLD BANK (Open Data API) ===
async function loadCountry(country) {
  const card = $('countryCard');
  const loading = card.querySelector('.card-loading');
  const content = card.querySelector('.country-content');
  show(loading); hide(content);
  setApiStatus('opendata', '');

  try {
    const [countryRes, indicatorsRes] = await Promise.all([
      fetch(`/api/opendata/country?name=${encodeURIComponent(country)}`),
      fetch(`/api/opendata/indicators?country=`) // Will be updated below
    ]);

    const countryJson = await countryRes.json();
    if (!countryJson.success) throw new Error(countryJson.error);
    const c = countryJson.data;

    // Get World Bank code (alpha3Code from country data)
    const alpha3 = c.alpha3Code || 'MEX';
    const wbRes = await fetch(`/api/opendata/indicators?country=${alpha3}`);
    const wbJson = await wbRes.json();

    $('countryFlag').src = c.flagUrl;
    $('countryFlag').alt = c.flagAlt || c.name;
    $('countryName').textContent = c.name;
    $('countryCapital').textContent = `🏛 ${c.capital} · ${c.region}`;

    const stats = [
      { label: 'Population', value: formatNumber(c.population) },
      { label: 'Area', value: formatNumber(c.area) + ' km²' },
      { label: 'Languages', value: c.languages.slice(0, 2).join(', ') || 'N/A' },
      { label: 'Currency', value: c.currencies[0] || 'N/A' },
      { label: 'Timezones', value: c.timezones[0] || 'N/A' },
      { label: 'Borders', value: c.borders.length ? c.borders.join(', ') : 'Island / none' },
    ];

    $('countryStats').innerHTML = stats.map(s => `
      <div class="country-stat">
        <div class="country-stat-label">${s.label}</div>
        <div class="country-stat-value">${s.value}</div>
      </div>
    `).join('');

    if (wbJson.success) {
      $('indicators').innerHTML = wbJson.data.map(ind => {
        const val = ind.latest;
        let displayVal = 'N/A';
        if (val) {
          if (ind.label.includes('GDP')) displayVal = '$' + formatNumber(val.value);
          else if (ind.label.includes('%')) displayVal = val.value.toFixed(1) + '%';
          else displayVal = formatNumber(val.value);
        }
        return `<div class="indicator-row">
          <div>
            <div class="indicator-label">${ind.label}</div>
            <div class="indicator-year">${val ? val.year : ''}</div>
          </div>
          <div class="indicator-value">${displayVal}</div>
        </div>`;
      }).join('');
    }

    hide(loading); show(content);
    setApiStatus('opendata', 'ok');
  } catch (err) {
    loading.innerHTML = `<span style="color:var(--accent-2)">⚠ ${err.message}</span>`;
    setApiStatus('opendata', 'error');
  }
}

// === REDDIT (Social API) ===
async function loadReddit(subreddit) {
  const card = $('socialCard');
  const loading = card.querySelector('.card-loading');
  const content = card.querySelector('.posts-content');
  show(loading); hide(content);
  setApiStatus('social', '');

  try {
    const res = await fetch(`/api/social/posts?subreddit=${subreddit}&sort=hot&limit=8`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    $('subredditName').textContent = subreddit;

    $('postsList').innerHTML = json.data.map((post, i) => `
      <a class="post-item" href="${post.permalink}" target="_blank" rel="noopener">
        <div class="post-rank">${String(i + 1).padStart(2, '0')}</div>
        <div class="post-body">
          <div class="post-title">${escapeHtml(post.title)}</div>
          <div class="post-meta">
            <span class="post-score">▲ ${formatNumber(post.score)}</span>
            <span>💬 ${formatNumber(post.numComments)}</span>
            <span>${timeSince(post.createdAt)}</span>
            ${post.flair ? `<span class="post-flair">${escapeHtml(post.flair)}</span>` : ''}
          </div>
        </div>
      </a>
    `).join('');

    hide(loading); show(content);
    setApiStatus('social', 'ok');
  } catch (err) {
    loading.innerHTML = `<span style="color:var(--accent-2)">⚠ ${err.message}</span>`;
    setApiStatus('social', 'error');
  }
}

// === ITUNES (Streaming API) ===
async function loadTracks(genre) {
  const card = $('streamingCard');
  const loading = card.querySelector('.card-loading');
  const content = card.querySelector('.tracks-content');
  show(loading); hide(content);
  setApiStatus('streaming', '');

  try {
    const res = await fetch(`/api/streaming/tracks?term=${encodeURIComponent(genre)}&limit=8`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    $('tracksList').innerHTML = json.data.map((track, i) => `
      <div class="track-item">
        <span class="track-num">${String(i + 1).padStart(2, '0')}</span>
        <img class="track-art" src="${track.artworkUrl || ''}" alt="${escapeHtml(track.title)}" loading="lazy">
        <div class="track-info">
          <div class="track-name">${escapeHtml(track.title)}</div>
          <div class="track-artist">${escapeHtml(track.artist)} · ${escapeHtml(track.genre || '')}</div>
        </div>
        ${track.previewUrl
          ? `<button class="track-preview" title="Preview" onclick="togglePreview(this, '${track.previewUrl}')">▶</button>`
          : '<span class="track-preview" style="opacity:0.2; cursor:default">—</span>'}
      </div>
    `).join('');

    hide(loading); show(content);
    setApiStatus('streaming', 'ok');
  } catch (err) {
    loading.innerHTML = `<span style="color:var(--accent-2)">⚠ ${err.message}</span>`;
    setApiStatus('streaming', 'error');
  }
}

// === AUDIO PREVIEW ===
function togglePreview(btn, url) {
  if (currentAudio && !currentAudio.paused) {
    currentAudio.pause();
    if (currentPlayBtn) {
      currentPlayBtn.textContent = '▶';
      currentPlayBtn.classList.remove('playing');
    }
    if (currentPlayBtn === btn) {
      currentAudio = null;
      currentPlayBtn = null;
      return;
    }
  }
  currentAudio = new Audio(url);
  currentAudio.play();
  currentPlayBtn = btn;
  btn.textContent = '⏸';
  btn.classList.add('playing');
  currentAudio.onended = () => {
    btn.textContent = '▶';
    btn.classList.remove('playing');
    currentAudio = null;
    currentPlayBtn = null;
  };
}

// === SEARCH ===
function handleSearch() {
  const val = $('citySearch').value.trim();
  if (!val) return;
  currentCity = val;
  currentCountry = val;
  $('cityHighlight').textContent = val;
  loadWeather(val);
  loadCountry(val);
  showToast(`Searching for "${val}"...`);
}

$('searchBtn').addEventListener('click', handleSearch);
$('citySearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') handleSearch();
});

$('subredditSelect').addEventListener('change', e => {
  loadReddit(e.target.value);
});

$('genreSelect').addEventListener('change', e => {
  loadTracks(e.target.value);
});

// === ESCAPE HTML ===
function escapeHtml(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(str).replace(/[&<>"']/g, c => map[c]);
}

// === INITIAL LOAD ===
(async function init() {
  await Promise.all([
    loadWeather(currentCity),
    loadCountry(currentCountry),
    loadReddit('worldnews'),
    loadTracks('pop hits'),
  ]);
})();
