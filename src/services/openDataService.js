const fetch = require('node-fetch');


const REST_COUNTRIES_URL = 'https://restcountries.com/v3.1';
const WORLD_BANK_URL = 'https://api.worldbank.org/v2';

// --- REST Countries ---

async function getCountryInfo(countryName) {
  const url = `${REST_COUNTRIES_URL}/name/${encodeURIComponent(countryName)}?fullText=false`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`REST Countries API error: ${response.status}`);
  const data = await response.json();
  const c = data[0];

  return {
    name: c.name.common,
    officialName: c.name.official,
    capital: c.capital?.[0] || 'N/A',
    region: c.region,
    subregion: c.subregion,
    population: c.population,
    area: c.area,
    languages: Object.values(c.languages || {}),
    currencies: Object.values(c.currencies || {}).map(cur => `${cur.name} (${cur.symbol})`),
    flagUrl: c.flags?.png,
    flagAlt: c.flags?.alt,
    timezones: c.timezones,
    borders: c.borders || [],
    callingCode: c.idd?.root + (c.idd?.suffixes?.[0] || ''),
    googleMapsUrl: c.maps?.googleMaps,
    coatOfArms: c.coatOfArms?.png,
    alpha3Code: c.cca3,
  };
}

async function getAllRegionCountries(region = 'Americas') {
  const url = `${REST_COUNTRIES_URL}/region/${region}?fields=name,population,flags,cca3,capital,region`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`REST Countries API error: ${response.status}`);
  const data = await response.json();

  return data
    .sort((a, b) => b.population - a.population)
    .slice(0, 20)
    .map(c => ({
      name: c.name.common,
      population: c.population,
      flagUrl: c.flags?.png,
      capital: c.capital?.[0] || 'N/A',
      code: c.cca3,
    }));
}

// --- World Bank API ---

async function getCountryInfo(countryName) {
  const url = `${REST_COUNTRIES_URL}/name/${encodeURIComponent(countryName)}?fullText=false`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Country not found: ${countryName}`);
  const data = await response.json();
 if (!data || !Array.isArray(data) || !data[0]) {
  throw new Error(`No data found for: "${countryName}"`);
}
  const c = data[0];
  // ... resto igual
  if (!data[1]) return [];

  return data[1]
    .filter(entry => entry.value !== null)
    .map(entry => ({
      year: entry.date,
      value: entry.value,
      indicator: entry.indicator?.value,
      country: entry.country?.value,
    }))
    .sort((a, b) => a.year - b.year);
}

async function getPopularIndicators(countryCode = 'MEX') {
  const indicators = [
    { code: 'NY.GDP.MKTP.CD', label: 'GDP (USD)' },
    { code: 'SP.POP.TOTL', label: 'Population' },
    { code: 'SL.UEM.TOTL.ZS', label: 'Unemployment (%)' },
    { code: 'EN.ATM.CO2E.PC', label: 'CO₂ Emissions (per capita)' },
  ];

  const results = await Promise.allSettled(
    indicators.map(ind => getWorldBankIndicator(countryCode, ind.code, 1))
  );

  return indicators.map((ind, i) => ({
    label: ind.label,
    code: ind.code,
    latest: results[i].status === 'fulfilled' && results[i].value.length > 0
      ? results[i].value[results[i].value.length - 1]
      : null,
  }));
}

module.exports = { getCountryInfo, getAllRegionCountries, getWorldBankIndicator, getPopularIndicators };
