import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import { searchWoolworths } from './scrapers/woolworths.js';
import { searchColes } from './scrapers/coles.js';
import { searchAldi } from './scrapers/aldi.js';
import './jobs/priceChecker.js';

const app = express();
app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const scrapers = {
  woolworths: searchWoolworths,
  coles: searchColes,
  aldi: searchAldi,
};

// ─── Health ────────────────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// ─── Search ────────────────────────────────────────────────────────────────────

app.get('/search', async (req, res) => {
  const q = req.query.q?.trim();
  if (!q) return res.status(400).json({ error: 'Missing query param: q' });

  // ?stores=woolworths,coles  (defaults to all)
  const requestedStores = req.query.stores
    ? req.query.stores.split(',').map(s => s.trim().toLowerCase())
    : Object.keys(scrapers);

  const results = await Promise.all(
    requestedStores.map(async store => {
      const fn = scrapers[store];
      if (!fn) return { store, result: null, error: 'Unknown store' };
      const result = await fn(q);
      return { store, result };
    })
  );

  res.json({ query: q, results });
});

// ─── Push token registration ───────────────────────────────────────────────────

app.post('/register-token', async (req, res) => {
  const { userId, expoToken } = req.body;
  if (!userId || !expoToken) {
    return res.status(400).json({ error: 'userId and expoToken required' });
  }

  const { error } = await supabase.from('push_tokens').upsert(
    { user_id: userId, expo_token: expoToken, updated_at: new Date().toISOString() },
    { onConflict: 'user_id' }
  );

  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// ─── Tracked products ──────────────────────────────────────────────────────────

app.get('/products/:userId', async (req, res) => {
  const { data, error } = await supabase
    .from('tracked_products')
    .select('*')
    .eq('user_id', req.params.userId);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/products', async (req, res) => {
  const { userId, name, searchTerm, alertPrice, stores } = req.body;
  if (!userId || !name || !searchTerm || alertPrice == null) {
    return res.status(400).json({ error: 'userId, name, searchTerm, alertPrice required' });
  }

  const { data, error } = await supabase
    .from('tracked_products')
    .insert({
      user_id: userId,
      name,
      search_term: searchTerm,
      alert_price: alertPrice,
      stores: stores ?? ['woolworths', 'coles', 'aldi'],
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

app.delete('/products/:id', async (req, res) => {
  const { error } = await supabase
    .from('tracked_products')
    .delete()
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// ─── Start ─────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});
