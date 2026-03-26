import { useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

export default function App() {
  const [state, setState] = useState({
    stocks: [],
    trades: [],
    optData: [],
    fundsData: [],
    fx: { USD: 31.991, JPY: 0.200427, ZAR: 1.869836, EUR: 36.8942 },
    cash: 0,
    fgi: 0,
  });
  const [tradeForm, setTradeForm] = useState({ symbol: '', price: '', quantity: '', type: 'buy', cur:'USD' });
  const [stockForm, setStockForm] = useState({ t:'', n:'', sh:'', p:'', cost:'', cur:'USD', type:'Stock', cat:'ETF' });

  useEffect(() => {
    async function load() {
      try {
        const r = await fetch(`${API_BASE}/portfolio`);
        if (!r.ok) throw new Error(`API 錯誤: ${r.status}`);
        const data = await r.json();
        setState(data);
      } catch (e) {
        console.error('無法讀取 API，使用預設狀態', e);
        // 保持預設狀態，不崩潰
      }
    }
    load();
  }, []);

  const persist = async nextState => {
    setState(nextState);
    try {
      await fetch(`${API_BASE}/portfolio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextState),
      });
    } catch (e) {
      console.error('同步後端失敗', e);
    }
  };

  const addTrade = async () => {
    if (!tradeForm.symbol || !tradeForm.price || !tradeForm.quantity) return;
    const newTrade = {
      date: new Date().toISOString().slice(0, 10),
      t: tradeForm.symbol.toUpperCase(),
      type: tradeForm.type === 'buy' ? 'Buy' : 'Sell',
      sh: Number(tradeForm.quantity),
      p: Number(tradeForm.price),
      cur: tradeForm.cur,
    };

    const nextState = { ...state, trades: [newTrade, ...state.trades] };
    await persist(nextState);

    setTradeForm({ symbol: '', price: '', quantity: '', type: 'buy', cur:'USD' });
  };

  const addStock = async () => {
    if (!stockForm.t || !stockForm.n || !stockForm.sh || !stockForm.p || !stockForm.cost) return;
    const newStock = {
      t: stockForm.t.toUpperCase(),
      n: stockForm.n,
      sh: Number(stockForm.sh),
      p: Number(stockForm.p),
      cost: Number(stockForm.cost),
      cur: stockForm.cur,
      type: stockForm.type,
      cat: stockForm.cat,
      currentPrice: Number(stockForm.p),
    };
    const nextState = { ...state, stocks: [...state.stocks, newStock] };
    await persist(nextState);
    setStockForm({ t:'', n:'', sh:'', p:'', cost:'', cur:'USD', type:'Stock', cat:'ETF' });
  };

  const refreshPrices = async () => {
    const symbols = Array.from(new Set([
      ...state.stocks.map(s => s.t),
      ...state.trades.map(tr => tr.t),
    ]));
    if (!symbols.length) {
      console.warn('沒有可更新的股票代號');
      return;
    }

    const bridge = {};
    await Promise.all(symbols.map(async (symbol) => {
      try {
        const r = await fetch(`${API_BASE}/stock-price/${symbol}`);
        if (!r.ok) {
          console.warn(`Stock price fetch for ${symbol} returned ${r.status}`);
          return;
        }
        const data = await r.json();
        if (data && typeof data.price === 'number') {
          bridge[symbol] = data.price;
        }
      } catch (e) {
        console.error(`Failed to fetch price for ${symbol}`, e);
      }
    }));

    const updatedStocks = state.stocks.map((stock) => {
      if (bridge[stock.t] != null) {
        return { ...stock, currentPrice: bridge[stock.t] };
      }
      return stock;
    });

    const added = symbols
      .filter(symbol => !state.stocks.find(s => s.t === symbol) && bridge[symbol] != null)
      .map(symbol => ({ t: symbol, n: symbol, sh: 0, p: 0, cost: 0, cur: 'USD', type: 'Stock', cat: '未知', currentPrice: bridge[symbol] }));

    const nextState = { ...state, stocks: [...updatedStocks, ...added] };
    setState(nextState);

    try {
      await fetch(`${API_BASE}/portfolio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextState),
      });
    } catch (e) {
      console.error('同步後端失敗', e);
    }

    console.log('刷新價格完成', bridge);
  };

  const getPositions = () => {
    const map = {};
    state.trades.forEach(tr => {
      const symbol = tr.t;
      if (!map[symbol]) map[symbol] = { quantity: 0, totalCost: 0 };
      if (tr.type === 'Buy') {
        map[symbol].quantity += tr.sh;
        map[symbol].totalCost += tr.sh * tr.p;
      } else {
        map[symbol].quantity -= tr.sh;
        map[symbol].totalCost -= tr.sh * tr.p;
      }
    });

    return Object.entries(map).map(([symbol, d]) => {
      const stock = state.stocks.find(s => s.t === symbol);
      const currentPrice = stock?.currentPrice || stock?.p || 0;
      const avgCost = d.quantity ? d.totalCost / d.quantity : 0;
      const marketValue = d.quantity * currentPrice;
      const pnl = marketValue - d.totalCost;
      const pnlPercent = d.totalCost ? (pnl / d.totalCost) * 100 : 0;
      return {
        symbol,
        quantity: d.quantity,
        avgCost,
        currentPrice,
        marketValue,
        pnl,
        pnlPercent,
      };
    });
  };

  const positions = getPositions();

  return (
    <div style={{ padding: 20, maxWidth: 980, margin: '0 auto' }}>
      <h1>React Portfolio Tracker</h1>
      <section style={{ marginBottom: 24 }}>
        <h2>新增交易</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,minmax(0,1fr))', gap: 8 }}>
          <input value={tradeForm.symbol} placeholder="代號" onChange={e => setTradeForm(v => ({ ...v, symbol: e.target.value }))} />
          <input type="number" value={tradeForm.price} placeholder="價格" onChange={e => setTradeForm(v => ({ ...v, price: e.target.value }))} />
          <input type="number" value={tradeForm.quantity} placeholder="股數" onChange={e => setTradeForm(v => ({ ...v, quantity: e.target.value }))} />
          <select value={tradeForm.type} onChange={e => setTradeForm(v => ({ ...v, type: e.target.value }))}>
            <option value="buy">買</option>
            <option value="sell">賣</option>
          </select>
          <select value={tradeForm.cur} onChange={e => setTradeForm(v => ({ ...v, cur: e.target.value }))}>
            <option value="USD">USD</option>
            <option value="TWD">TWD</option>
          </select>
          <button onClick={addTrade}>送出</button>
        </div>
      </section>
      <section style={{ marginBottom: 24 }}>
        <h2>新增持股</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8,minmax(0,1fr))', gap: 8 }}>
          <input value={stockForm.t} placeholder="代號" onChange={e => setStockForm(v => ({ ...v, t: e.target.value }))} />
          <input value={stockForm.n} placeholder="名稱" onChange={e => setStockForm(v => ({ ...v, n: e.target.value }))} />
          <input type="number" value={stockForm.sh} placeholder="股數" onChange={e => setStockForm(v => ({ ...v, sh: e.target.value }))} />
          <input type="number" value={stockForm.p} placeholder="現價" onChange={e => setStockForm(v => ({ ...v, p: e.target.value }))} />
          <input type="number" value={stockForm.cost} placeholder="成本" onChange={e => setStockForm(v => ({ ...v, cost: e.target.value }))} />
          <select value={stockForm.cur} onChange={e => setStockForm(v => ({ ...v, cur: e.target.value }))}>
            <option value="USD">USD</option>
            <option value="TWD">TWD</option>
          </select>
          <select value={stockForm.type} onChange={e => setStockForm(v => ({ ...v, type: e.target.value }))}>
            <option value="Stock">Stock</option>
            <option value="ETF">ETF</option>
          </select>
          <input value={stockForm.cat} placeholder="類別" onChange={e => setStockForm(v => ({ ...v, cat: e.target.value }))} />
          <button onClick={addStock} style={{ gridColumn: '1 / -1' }}>新增持股</button>
        </div>
      </section>
      <section style={{ marginBottom: 24 }}>
        <h2>持倉 <button onClick={refreshPrices} style={{ marginLeft: 10 }}>刷新價格</button></h2>
        <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>股票</th>
              <th>數量</th>
              <th>平均成本</th>
              <th>現價</th>
              <th>市值</th>
              <th>損益</th>
              <th>損益%</th>
            </tr>
          </thead>
          <tbody>
            {positions.map(pos => (
              <tr key={pos.symbol}>
                <td>{pos.symbol}</td>
                <td>{pos.quantity}</td>
                <td>{pos.avgCost.toFixed(2)}</td>
                <td>{pos.currentPrice.toFixed(2)}</td>
                <td>{pos.marketValue.toFixed(2)}</td>
                <td style={{ color: pos.pnl >= 0 ? 'green' : 'red' }}>{pos.pnl.toFixed(2)}</td>
                <td style={{ color: pos.pnlPercent >= 0 ? 'green' : 'red' }}>{pos.pnlPercent.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2>交易紀錄</h2>
        <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>日期</th>
              <th>代號</th>
              <th>類型</th>
              <th>股數</th>
              <th>價格</th>
              <th>幣別</th>
            </tr>
          </thead>
          <tbody>
            {state.trades.map((tr, idx) => (
              <tr key={`${tr.t}-${idx}`}>
                <td>{tr.date}</td>
                <td>{tr.t}</td>
                <td>{tr.type}</td>
                <td>{tr.sh}</td>
                <td>{tr.p}</td>
                <td>{tr.cur}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
