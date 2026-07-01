require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const streamingRouter = require('./src/controllers/streamingController');
const socialRouter = require('./src/controllers/socialController');
const openDataRouter = require('./src/controllers/openDataController');
const geoRouter = require('./src/controllers/geoController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'src/public')));

// API Routes
app.use('/api/streaming', streamingRouter);
app.use('/api/social', socialRouter);
app.use('/api/opendata', openDataRouter);
app.use('/api/geo', geoRouter);

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'src/public/index.html'));
});

app.listen(PORT, () => {
  console.log(`\n World Pulse Dashboard running at http://localhost:${PORT}\n`);
});
