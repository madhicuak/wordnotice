const express = require('express');
const router = express.Router();
const { searchCity, getWeatherByCoords, getWeatherByCity, getLocationFromIP } = require('../services/geoService');


router.get('/weather', async (req, res) => {
  try {
    const { city, lat, lon } = req.query;
    if (lat && lon) {
      const weather = await getWeatherByCoords(parseFloat(lat), parseFloat(lon));
      res.json({ success: true, data: { weather } });
    } else if (city) {
      const result = await getWeatherByCity(city);
      res.json({ success: true, data: result });
    } else {
      res.status(400).json({ success: false, error: 'Provide a city name or lat/lon query params' });
    }
  } catch (err) {
    const status = err.message.includes('not set') ? 503 : 500;
    res.status(status).json({ success: false, error: err.message });
  }
});

// GET /api/geo/search?q=Paris
router.get('/search', async (req, res) => {
  try {
    const { q = 'Mexico City', limit = 5 } = req.query;
    const cities = await searchCity(q, parseInt(limit) || 5);
    res.json({ success: true, data: cities, count: cities.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


router.get('/locate', async (req, res) => {
  try {
    const location = await getLocationFromIP();
    res.json({ success: true, data: location });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
