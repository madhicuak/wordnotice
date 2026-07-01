const fetch = require('node-fetch');

/**
 * Streaming Service
 * API: iTunes Search API (Apple) — no authentication required
 * Docs: https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/
 *
 * Fetches top tracks for a given genre/term from iTunes.
 */

const ITUNES_BASE_URL = 'https://itunes.apple.com';

async function getTopTracks(term = 'top hits', limit = 10) {
  const url = `${ITUNES_BASE_URL}/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}&country=US`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`iTunes API error: ${response.status}`);
  const data = await response.json();

  return data.results.map(track => ({
    id: track.trackId,
    title: track.trackName,
    artist: track.artistName,
    album: track.collectionName,
    genre: track.primaryGenreName,
    previewUrl: track.previewUrl,
    artworkUrl: track.artworkUrl100,
    trackUrl: track.trackViewUrl,
    price: track.trackPrice,
    releaseDate: track.releaseDate,
  }));
}

async function getTopPodcasts(term = 'technology', limit = 5) {
  const url = `${ITUNES_BASE_URL}/search?term=${encodeURIComponent(term)}&media=podcast&entity=podcast&limit=${limit}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`iTunes Podcast API error: ${response.status}`);
  const data = await response.json();

  return data.results.map(pod => ({
    id: pod.collectionId,
    name: pod.collectionName,
    author: pod.artistName,
    genre: pod.primaryGenreName,
    artworkUrl: pod.artworkUrl100,
    feedUrl: pod.feedUrl,
    trackCount: pod.trackCount,
  }));
}

module.exports = { getTopTracks, getTopPodcasts };
