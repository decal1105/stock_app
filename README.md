# Stock App (React + Vite)

此專案為股票 / 資產追蹤器，使用 React + Vite 前端，Node.js/Express 後端，Firebase Firestore 資料庫。

## 目前已完成功能

- 前端 (React)
  - 加入交易 (買/賣)
  - 加入股票持倉
  - 持倉統計（平均成本、數量、現價、市值、損益、損益%）
  - 刷新股票價格（從 Alpha Vantage API）
  - 交易紀錄表
  - API 同步：`GET /api/portfolio`、`POST /api/portfolio`
- 後端 (Node + Express)
  - `server/index.js` 提供 API
  - Supabase Firestore（實際為 Supabase Postgres + JSON）永續化狀態
  - 股票價格 API：`GET /api/stock-price/:symbol` (Alpha Vantage)
  - 貨幣參數與現金/FGI 整合
- 內建可投入本地環境或真實 DB
  - local dev = `npm run dev` + `npm run server`
  - 轉部署可選 Firebase / Supabase

## 快速啟動

1. 安裝依賴

```bash
npm install
```

2. 依 `.env.example` 將環境變數填入 `.env`

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ALPHA_VANTAGE_API_KEY=your-alpha-vantage-api-key
PORT=4000
VITE_API_BASE=http://localhost:4000/api
```

註：Alpha Vantage API key 可從 https://www.alphavantage.co/support/#api-key 免費取得

3. 啟動伺服器

```bash
npm run start
```

4. 打開瀏覽器：`http://localhost:5173`

## API

- `GET /api/portfolio`
- `POST /api/portfolio` (整份狀態)
- `POST /api/portfolio/stocks` (新增單筆持股)
- `POST /api/portfolio/trades` (新增單筆交易)
- `GET /api/stock-price/:symbol` (獲取股票現價)

## Supabase Table (建立指令)

在 Supabase SQL Editor 執行：

```sql
create table if not exists portfolio_tracker (
  id text primary key,
  payload jsonb not null
);

insert into portfolio_tracker (id, payload)
values ('default', '{"stocks":[],"optData":[],"fundsData":[],"trades":[],"fx":{"USD":31.991,"JPY":0.200427,"ZAR":1.869836,"EUR":36.8942},"cash":0,"fgi":0}');
```

## 目前檔案說明

- `src/App.jsx`：主 React 應用，含前端 CRUD + API call
- `server/index.js`：Express API + Firebase Firestore 寫讀
- `.env.example`：環境變數範例
- `portfolio_tracker_2025.html`：原本 localStorage 版本備份，可單檔使用

## 部署小抄

1. 將 `dist` 結果部署到靜態網站（Netlify/Vercel/Cloudflare）
2. API 部署：Heroku / Render / Fly.io / Vercel Serverless 等
3. Firebase 設定包含：Service Account JSON、Firestore 權限
4. 若要改 Supabase：替換 `server/index.js` 為 Supabase 管理程式即可

## Vercel 同一 repo 完整部署

已新增 **`vercel.json`** + `api/*` 兩個路由（`/api/portfolio`, `/api/portfolio/stocks`, `/api/portfolio/trades`, `/api/stock-price/:symbol`）。
如需在 Vercel 一次完成：

- Vercel 環境變數：
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `ALPHA_VANTAGE_API_KEY`
- 入口：`npm run build` -> `dist`
- API 可從 `https://<your-app>.vercel.app/api/portfolio` 存取

### 本地啟動（保留）

- `npm run dev` -> React 前端, 連到 `http://localhost:5173`
- `npm run server` -> 本地 Express API（可跳過，如果直接用 Vercel API）

### 生产模式前端 API 地址

- `VITE_API_BASE`：
  - 本地開發：`http://localhost:4000/api`
  - Vercel：`/api`

