import { useState } from "react";

export default function App() {
  const [trades, setTrades] = useState([]);
  const [form, setForm] = useState({
    symbol: "",
    price: "",
    quantity: "",
    type: "buy"
  });

  // 新增交易
  const addTrade = () => {
    if (!form.symbol || !form.price || !form.quantity) return;

    setTrades([
      ...trades,
      {
        ...form,
        price: Number(form.price),
        quantity: Number(form.quantity)
      }
    ]);

    setForm({ symbol: "", price: "", quantity: "", type: "buy" });
  };

  // 計算持倉（核心邏輯 = Excel統計）
  const getPositions = () => {
    const map = {};

    trades.forEach(t => {
      if (!map[t.symbol]) {
        map[t.symbol] = {
          quantity: 0,
          totalCost: 0
        };
      }

      if (t.type === "buy") {
        map[t.symbol].quantity += t.quantity;
        map[t.symbol].totalCost += t.price * t.quantity;
      } else {
        map[t.symbol].quantity -= t.quantity;
        map[t.symbol].totalCost -= t.price * t.quantity;
      }
    });

    return Object.entries(map).map(([symbol, data]) => {
      const avgCost =
        data.quantity > 0 ? data.totalCost / data.quantity : 0;

      return {
        symbol,
        quantity: data.quantity,
        avgCost
      };
    });
  };

  const positions = getPositions();

  return (
    <div style={{ padding: 20 }}>
      <h1>股票管理系統</h1>

      {/* 表單 */}
      <div>
        <input
          placeholder="股票代碼"
          value={form.symbol}
          onChange={e => setForm({ ...form, symbol: e.target.value })}
        />
        <input
          placeholder="價格"
          type="number"
          value={form.price}
          onChange={e => setForm({ ...form, price: e.target.value })}
        />
        <input
          placeholder="數量"
          type="number"
          value={form.quantity}
          onChange={e => setForm({ ...form, quantity: e.target.value })}
        />

        <select
          value={form.type}
          onChange={e => setForm({ ...form, type: e.target.value })}
        >
          <option value="buy">買</option>
          <option value="sell">賣</option>
        </select>

        <button onClick={addTrade}>新增交易</button>
      </div>

      {/* 持倉 */}
      <h2>持倉</h2>
      <table border="1" cellPadding="10">
        <thead>
          <tr>
            <th>股票</th>
            <th>數量</th>
            <th>平均成本</th>
          </tr>
        </thead>
        <tbody>
          {positions.map(p => (
            <tr key={p.symbol}>
              <td>{p.symbol}</td>
              <td>{p.quantity}</td>
              <td>{p.avgCost.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}