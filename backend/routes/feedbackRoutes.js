const express = require('express');
const Feedback = require('../models/feedbacks');

const router = express.Router();

  // GET feedbacks with optional pagination (newest first)
  router.get('/', async (req, res) => {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const skip = (page - 1) * limit;

      const [items, total] = await Promise.all([
        Feedback.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Feedback.countDocuments()
      ]);
      res.json({ items, total, page, limit, hasMore: skip + items.length < total });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch feedbacks' });
    }
  });

  // GET latest since timestamp (ISO string or ms)
  router.get('/latest', async (req, res) => {
    try {
      const sinceRaw = req.query.since;
      if (!sinceRaw) return res.json({ items: [] });
      const since = new Date(isNaN(Number(sinceRaw)) ? sinceRaw : Number(sinceRaw));
      if (isNaN(since.getTime())) return res.status(400).json({ error: 'Invalid since' });
      const items = await Feedback.find({ createdAt: { $gt: since } }).sort({ createdAt: 1 }).lean();
      res.json({ items });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch latest' });
    }
  });

  // GET count only
  router.get('/count', async (req, res) => {
    try {
      const total = await Feedback.countDocuments();
      res.json({ total });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch count' });
    }
  });

  // POST new feedback
  router.post('/', async (req, res) => {
    try {
      const { username, message } = req.body || {};
      if (!username || !message) {
        return res.status(400).json({ error: 'username and message are required' });
      }

      const feedback = new Feedback({ username, message });
      const saved = await feedback.save();
      res.status(201).json(saved);
    } catch (err) {
      res.status(500).json({ error: 'Failed to save feedback' });
    }
  });

  // DELETE feedback (admin only via header PIN)
  router.delete('/:id', async (req, res) => {
    try {
      const adminPin = process.env.ADMIN_PIN || '';
      const provided = req.header('x-admin-pin') || '';
      if (!adminPin || provided !== adminPin) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      const { id } = req.params;
      const deleted = await Feedback.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ error: 'Not found' });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete' });
    }
  });

module.exports = router;
