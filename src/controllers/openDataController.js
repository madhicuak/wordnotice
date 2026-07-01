const express = require('express');
const router = express.Router();
const {
  getCountryInfo,
  getAllRegionCountries,
  getWorldBankIndicator,
  getPopularIndicators,
} = require('../services/openDataService');


router.get('/country', async (req, res) => {
  try {
    const { name = 'Mexico' } = req.query;
    const country = await getCountryInfo(name);
    res.json({ success: true, data: country });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/region', async (req, res) => {
  try {
    const { region = 'Americas' } = req.query;
    const countries = await getAllRegionCountries(region);
    res.json({ success: true, data: countries, count: countries.length, region });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


router.get('/worldbank', async (req, res) => {
  try {
    const { country = 'MEX', indicator = 'NY.GDP.MKTP.CD', years = 5 } = req.query;
    const data = await getWorldBankIndicator(country, indicator, parseInt(years) || 5);
    res.json({ success: true, data, count: data.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


router.get('/indicators', async (req, res) => {
  try {
    const { country = 'MEX' } = req.query;
    const data = await getPopularIndicators(country);
    res.json({ success: true, data, country });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
