import validUrl from 'valid-url';
import { nanoid } from 'nanoid';
import Url from '../models/Url.js';

const isProd = process.env.NODE_ENV === 'production';
const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

export async function createShortUrl(req, res) {
  try {
    const { longUrl, customAlias, expireInDays } = req.body;

    if (!longUrl || !validUrl.isWebUri(longUrl)) {
      return res.status(400).json({ error: 'Invalid or missing longUrl' });
    }

    // Reuse existing mapping if same longUrl and alias not requested
    if (!customAlias) {
      const existing = await Url.findOne({ longUrl, expiresAt: { $exists: false } });
      if (existing) {
        return res.status(200).json({
          shortUrl: `${BASE_URL}/${existing.shortId}`,
          shortId: existing.shortId,
          longUrl: existing.longUrl,
          clicks: existing.clicks,
          createdAt: existing.createdAt,
        });
      }
    }

    let shortId = customAlias?.trim();

    if (shortId) {
      // Validate custom alias
      if (!/^[a-zA-Z0-9_-]{3,30}$/.test(shortId)) {
        return res.status(400).json({ error: 'customAlias must be 3-30 chars: letters, numbers, _ or -' });
      }
      const taken = await Url.findOne({ shortId });
      if (taken) return res.status(409).json({ error: 'customAlias already in use' });
    } else {
      shortId = nanoid(8);
    }

    const doc = await Url.create({
      shortId,
      longUrl,
      expiresAt: expireInDays ? new Date(Date.now() + Number(expireInDays) * 86400000) : undefined,
    });

    return res.status(201).json({
      shortUrl: `${BASE_URL}/${doc.shortId}`,
      shortId: doc.shortId,
      longUrl: doc.longUrl,
      clicks: doc.clicks,
      createdAt: doc.createdAt,
      expiresAt: doc.expiresAt || null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}

export async function resolveShortUrl(req, res) {
  try {
    const { id } = req.params;

    const url = await Url.findOne({ shortId: id });
    if (!url) return res.status(404).send('Not found');

    // If expired, treat as not found
    if (url.expiresAt && url.expiresAt < new Date()) {
      await Url.deleteOne({ _id: url._id });
      return res.status(404).send('Link expired');
    }

    url.clicks += 1;
    url.lastAccessedAt = new Date();
    await url.save();

    // Preserve UTM/query params if any are appended to the short link
    const original = new URL(url.longUrl);
    const incoming = new URL(req.protocol + '://' + req.get('host') + req.originalUrl);

    // Merge only if target has no conflicting params
    incoming.searchParams.forEach((v, k) => {
      if (!original.searchParams.has(k)) original.searchParams.set(k, v);
    });

    return res.redirect(original.toString());
  } catch (err) {
    console.error(err);
    return res.status(500).send('Server error');
  }
}

export async function getStats(req, res) {
  try {
    const { id } = req.params;
    const url = await Url.findOne({ shortId: id });
    if (!url) return res.status(404).json({ error: 'Not found' });

    return res.json({
      shortId: url.shortId,
      longUrl: url.longUrl,
      clicks: url.clicks,
      lastAccessedAt: url.lastAccessedAt || null,
      createdAt: url.createdAt,
      expiresAt: url.expiresAt || null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}