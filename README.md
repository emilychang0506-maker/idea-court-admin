# 白癡喔，有人做過了啦（前台）

## 檔案說明
- `index.html`：頁面結構（五個場景）
- `css/style.css`：樣式
- `js/config.js`：轉場參數（CFG）、所有台詞文案（COPY）、示範資料
- `js/assets.js`：素材對照表（圖片、音樂路徑）
- `js/audio.js`：全站唯一的背景音樂管理
- `js/main.js`：場景流程與互動
- `assets/`：圖片與音樂

## 換素材
把新檔案放進對應資料夾，**檔名與副檔名保持一致**即可覆蓋；若要改檔名，到 `js/assets.js` 改路徑。

## 換台詞
打開 `js/config.js`：`COPY.pick` 填 A／B／C／D 可切換審判長第二句；「磅！磅！」在 `COPY.bang`。

## 上傳到 GitHub Pages
1. 先解壓縮，**不要直接上傳 zip**。
2. repository 頁面 → Add file → Upload files，把資料夾**裡面**的全部內容拖進去（`index.html` 要在最上層）→ Commit。
3. Settings → Pages → Source 選 Deploy from a branch → main、/(root) → Save。
4. 更新時同樣上傳同名檔案覆蓋；若畫面沒變，請強制重新整理（Ctrl／Cmd + Shift + R）。

目前結果頁仍是「示範資料」，尚未連接資料庫。

## 資料庫串接（第四階段）
- `js/config.js`：Supabase 網址與**公開**金鑰（只能放 publishable key，絕對不要放 secret 金鑰）。
- `js/data.js`：讀取「已發布」案例、關鍵字與比對設定（玩家只有讀取權限，由資料庫 RLS 把關）。
- `js/matcher.js`：關鍵字比對引擎，與後台測試室是同一份規則。
- 結果有四種：找到相似案例、未找到、資料不足、無法連線（會顯示重試，不會假裝有結果）。
