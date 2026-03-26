import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseKey) {
  console.warn('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set. API 可能無法存取資料。');
}

const supabase = createClient(supabaseUrl || '', supabaseKey || '');

async function getState() {
  const { data, error } = await supabase
    .from('portfolio_tracker')
    .select('payload')
    .eq('id', 'default');

  if (error) {
    console.error('讀取 Supabase 失敗', error);
    return { stocks: [], optData: [], fundsData: [], trades: [], fx: { USD:31.991, JPY:0.200427, ZAR:1.869836, EUR:36.8942 }, cash:0, fgi:0 };
  }

  if (!data || data.length === 0) {
    const blank = { stocks: [], optData: [], fundsData: [], trades: [], fx: { USD:31.991, JPY:0.200427, ZAR:1.869836, EUR:36.8942 }, cash:0, fgi:0 };
    await supabase.from('portfolio_tracker').insert([{ id: 'default', payload: blank }]);
    return blank;
  }

  return data[0].payload;
}

async function saveState(state) {
  const { error } = await supabase.from('portfolio_tracker').upsert({ id: 'default', payload: state }, { onConflict: 'id' });
  if (error) console.error('存檔至 Supabase 失敗', error);
}

app.get('/api/portfolio', async (req, res) => {
  try {
    const data = await getState();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '讀取資料失敗' });
  }
});

app.post('/api/portfolio', async (req, res) => {
  try {
    const state = req.body;
    await saveState(state);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '儲存資料失敗' });
  }
});

app.post('/api/portfolio/stocks', async (req, res) => {
  try {
    const payload = req.body;
    const state = await getState();
    state.stocks = [...(state.stocks || []), payload];
    await saveState(state);
    res.json(state.stocks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '新增股票失敗' });
  }
});

app.post('/api/portfolio/trades', async (req, res) => {
  try {
    const payload = req.body;
    const state = await getState();
    state.trades = [payload, ...(state.trades || [])];
    await saveState(state);
    res.json(state.trades);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '新增交易失敗' });
  }
});

app.get('/api/stock-price/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'API key not configured' });
    }
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`;
    const response = await axios.get(url);
    const data = response.data;
    if (data['Global Quote']) {
      const price = parseFloat(data['Global Quote']['05. price']);
      res.json({ symbol, price });
    } else {
      res.status(404).json({ error: 'Stock not found' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stock price' });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Portfolio API running on http://localhost:${port}`);
});
