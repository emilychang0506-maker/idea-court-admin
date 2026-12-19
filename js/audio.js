/* ===== 全站唯一的背景音樂管理 ===== */
const BGM={a:new Audio(BGM_SRC),on:true,
 start(){this.a.loop=true;this.a.volume=.3;this.a.muted=!this.on;this.a.play().catch(()=>{})},
 toggle(){this.on=!this.on;this.a.muted=!this.on;document.querySelector('#mute').textContent=this.on?'♪ 音樂開':'♪ 音樂關'}};
document.querySelector('#mute').onclick=()=>BGM.toggle();
