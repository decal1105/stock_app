import axios from 'axios';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { symbol } = req.query;
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  if (!symbol) {
    return res.status(400).json({ error: 'Symbol required' });
  }

  try {
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}&apikey=${apiKey}`;
    const response = await axios.get(url, { timeout: 15000 });
    const data = response.data;
    if (data['Global Quote'] && data['Global Quote']['05. price']) {
      const price = parseFloat(data['Global Quote']['05. price']);
      if (!Number.isNaN(price)) {
        return res.status(200).json({ symbol, price });
      }
    }
    return res.status(404).json({ error: 'Stock not found' });
  } catch (err) {
    console.error('api/stock-price error', err);
    return res.status(500).json({ error: 'Failed to fetch stock price' });
  }
}
