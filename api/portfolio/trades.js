import supabase from '../../supabase.js';

async function getState() {
  const { data, error } = await supabase
    .from('portfolio_tracker')
    .select('payload')
    .eq('id', 'default')
    .single();

  if (error) {
    console.error('Supabase getState error', error);
    throw error;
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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const payload = req.body;
    const state = await getState();
    state.trades = [payload, ...(state.trades || [])];
    await saveState(state);
    return res.status(200).json(state.trades);
  } catch (error) {
    console.error('API /api/portfolio/trades error', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
