const express = require('express');
const router = express.Router();
const { getSubredditPosts, getSubredditInfo } = require('../services/socialService');

/**
 * Social Media Controller
 * Routes for Reddit JSON API data
 */

// GET /api/social/posts?subreddit=worldnews&sort=hot&limit=10
router.get('/posts', async (req, res) => {
  try {
    const { subreddit = 'worldnews', sort = 'hot', limit = 10 } = req.query;
    const validSorts = ['hot', 'new', 'top', 'rising'];
    const sortBy = validSorts.includes(sort) ? sort : 'hot';
    const posts = await getSubredditPosts(subreddit, sortBy, Math.min(parseInt(limit) || 10, 25));
    res.json({ success: true, data: posts, count: posts.length, subreddit, sort: sortBy });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/social/info?subreddit=worldnews
router.get('/info', async (req, res) => {
  try {
    const { subreddit = 'worldnews' } = req.query;
    const info = await getSubredditInfo(subreddit);
    res.json({ success: true, data: info });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
