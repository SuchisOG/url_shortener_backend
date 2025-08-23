import { Router } from 'express';
import { createShortUrl, resolveShortUrl, getStats } from '../controllers/urlController.js';


const router = Router();


// API
router.post('/api/shorten', createShortUrl);
router.get('/api/stats/:id', getStats);


// Redirect handler must be last to avoid catching /api/*
router.get('/:id', resolveShortUrl);


export default router;