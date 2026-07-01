const fetch = require('node-fetch');

/**
 * Social Media Service
 * API: Reddit JSON API — no authentication required for public subreddit data
 * Docs: https://www.reddit.com/dev/api/
 *
 * Fetches hot/top posts from any public subreddit.
 */

const REDDIT_BASE_URL = 'https://www.reddit.com';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json',
};
async function getSubredditPosts(subreddit = 'worldnews', sort = 'hot', limit = 10) {
  const url = `${REDDIT_BASE_URL}/r/${subreddit}/${sort}.json?limit=${limit}`;
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`Reddit API error: ${response.status}`);
  const data = await response.json();

  return data.data.children.map(({ data: post }) => ({
    id: post.id,
    title: post.title,
    author: post.author,
    subreddit: post.subreddit,
    score: post.score,
    upvoteRatio: post.upvote_ratio,
    numComments: post.num_comments,
    url: post.url,
    permalink: `https://reddit.com${post.permalink}`,
    thumbnail: post.thumbnail?.startsWith('http') ? post.thumbnail : null,
    selftext: post.selftext?.slice(0, 300) || null,
    createdAt: new Date(post.created_utc * 1000).toISOString(),
    flair: post.link_flair_text,
    isVideo: post.is_video,
  }));
}

async function getSubredditInfo(subreddit = 'worldnews') {
  const url = `${REDDIT_BASE_URL}/r/${subreddit}/about.json`;
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`Reddit API error: ${response.status}`);
  const data = await response.json();
  const d = data.data;

  return {
    name: d.display_name,
    title: d.title,
    description: d.public_description,
    subscribers: d.subscribers,
    activeUsers: d.active_user_count,
    iconUrl: d.icon_img || d.community_icon,
    created: new Date(d.created_utc * 1000).toISOString(),
    over18: d.over18,
  };
}

module.exports = { getSubredditPosts, getSubredditInfo };
