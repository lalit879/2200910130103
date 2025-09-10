import express from 'express';
import { loggingMiddleware } from '../middleware/loggingMiddleware.js';

const router = express.Router();

const urls = new Map();    // shortcode => { url, expiry, createdAt, validity }
const stats = new Map();   // shortcode => [ { timestamp, referrer, ip } ]

function generateShortcode() {
  return Math.random().toString(36).substr(2, 6);
}
function isValidShortcode(code) {
  return /^[a-zA-Z0-9]{4,12}$/.test(code);
}

router.post('/shorturls', async (req, res, next) => {
  try {
    const { url, validity = 30, shortcode } = req.body;
    if (!url || typeof url !== 'string') {
      await Log('backend', 'warn', 'create', 'Invalid or missing URL');
      return res.status(400).json({ error: "Invalid or missing URL" });
    }
    let code = shortcode;
    if (code) {
      if (!isValidShortcode(code)) {
        await Log('backend', 'warn', 'create', 'Invalid custom shortcode');
        return res.status(400).json({ error: "Invalid shortcode" });
      }
      if (urls.has(code)) {
        await Log('backend', 'warn', 'create', 'Shortcode already exists');
        return res.status(409).json({ error: "Shortcode already exists" });
      }
    } else {
      do {
        code = generateShortcode();
      } while (urls.has(code));
    }
    const expiryDate = new Date(Date.now() + validity * 60000).toISOString();
    const entry = { url, expiry: expiryDate, createdAt: new Date().toISOString(), validity };
    urls.set(code, entry);
    await Log('backend', 'info', 'create', `Short URL created: ${code}`);
    res.status(201).json({
      shortLink: `http://localhost:3000/${code}`,
      expiry: expiryDate
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:shortcode', async (req, res, next) => {
  try {
    const { shortcode } = req.params;
    const entry = urls.get(shortcode);
    if (!entry) {
      await Log('backend', 'warn', 'redirect', 'Shortcode not found');
      return res.status(404).json({ error: "Shortcode not found" });
    }
    if (new Date() > new Date(entry.expiry)) {
      await Log('backend', 'warn', 'redirect', 'Shortcode expired');
      return res.status(410).json({ error: "Shortcode expired" });
    }
    const click = {
      timestamp: new Date().toISOString(),
      referrer: req.get('Referer') || 'Direct',
      ip: req.ip
    };
    if (!stats.has(shortcode)) stats.set(shortcode, []);
    stats.get(shortcode).push(click);
    await Log('backend', 'info', 'redirect', `Redirected: ${shortcode}`);
    res.redirect(entry.url);
  } catch (err) {
    next(err);
  }
});

router.get('/shorturls/:shortcode', async (req, res, next) => {
  try {
    const { shortcode } = req.params;
    const entry = urls.get(shortcode);
    if (!entry) {
      await Log('backend', 'warn', 'stats', 'Shortcode not found for stats');
      return res.status(404).json({ error: "Shortcode not found" });
    }
    const clickData = stats.get(shortcode) || [];
    await Log('backend', 'info', 'stats', `Stats requested: ${shortcode}`);
    res.json({
      originalUrl: entry.url,
      createdAt: entry.createdAt,
      expiry: entry.expiry,
      totalClicks: clickData.length,
      clicks: clickData
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', (req, res) => {
  res.send('Server Started');
});

export default router;
