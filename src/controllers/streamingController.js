const express = require('express');
const router = express.Router();
const { getTopTracks, getTopPodcasts } = require('../services/streamingService');


router.get('/tracks', async (req, res) => {
  try {
    const { term = 'top hits 2024', limit = 10 } = req.query;
    const tracks = await getTopTracks(term, Math.min(parseInt(limit) || 10, 25));
    res.json({ success: true, data: tracks, count: tracks.length, term });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


router.get('/podcasts', async (req, res) => {
  try {
    const { term = 'technology', limit = 5 } = req.query;
    const podcasts = await getTopPodcasts(term, Math.min(parseInt(limit) || 5, 15));
    res.json({ success: true, data: podcasts, count: podcasts.length, term });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
