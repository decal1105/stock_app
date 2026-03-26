import supabase from './supabase';

async function getState() {
  const { data, error } = await supabase
    .from('portfolio_tracker')
    .select('payload')
    .eq('id', 'default')
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Supabase getState error', error);
    throw error;
  }

  if (!data) {
    const blank = {
      stocks: [],
      optData: [],
      fundsData: [],
      trades: [],
      fx: { USD: 31.991, JPY: 0.200427, ZAR: 1.869836, EUR: 36.8942 },
      cash: 0,
      fgi: 0,
    };
    await supabase.from('portfolio_tracker').upsert([{ id: 'default', payload: blank }]);
    return blank;
  }

  return data.payload;
}

async function saveState(state) {
  const { error } = await supabase.from('portfolio_tracker').upsert({ id: 'default', payload: state });
  if (error) {
    console.error('Supabase saveState error', error);
    throw error;
  }
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const state = await getState();
      return res.status(200).json(state);
    }

    if (req.method === 'POST') {
      const state = req.body;
      await saveState(state);
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET,POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('API /api/portfolio error', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
