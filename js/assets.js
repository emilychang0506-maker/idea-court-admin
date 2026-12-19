/* ===== 素材對照表 =====
   換圖：把同名檔案直接覆蓋即可（建議保持檔名與格式），或改下面的路徑。
   greet / smug / shock / think / smirk 目前都暫用同一張招手圖，之後有新表情再各自指定。 */
const A='assets/';
const ART={
  greet:A+'character/greet.png',  smug:A+'character/greet.png',  shock:A+'character/greet.png',
  think:A+'character/greet.png',  smirk:A+'character/greet.png',
  judge:A+'courtroom/judge.webp',   // 法庭裡的審判長（含審判席）
  logo:A+'ui/logo.webp',            // 首頁 Logo
  review:A+'character/review.webp', // 審查中
  win:A+'character/win.webp',       // 找到相似案例
  lose:A+'character/lose.webp'      // 未找到相似案例
};
const BGM_SRC=A+'audio/bgm.mp3';    // 背景音樂
