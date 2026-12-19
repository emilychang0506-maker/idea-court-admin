# 後台（案例管理）

放在**另一個** GitHub repository，開啟 Pages 後就是後台網址。登入帳號是 Supabase Authentication 裡、且已加入管理員名單的帳號。

- `js/config.js`：Supabase 網址與**公開**金鑰（不要放 secret 金鑰）。
- `js/api.js`：所有資料庫操作。
- `js/vendor/supabase.js`：Supabase 官方程式庫（本機版，不依賴外部 CDN）。

後台網址就算被知道，沒有管理員帳號也無法讀寫資料，權限由資料庫的 RLS 規則把關。

## 第二批功能
- 關鍵字管理、比對規則（權重與門檻）、測試室、CSV 匯入／匯出。
- `js/matcher.js`：關鍵字比對引擎，後台測試室與之後的前台共用，規則寫在檔案開頭的註解。
