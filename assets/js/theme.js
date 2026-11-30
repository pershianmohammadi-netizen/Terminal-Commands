/* ================= theme.js — حالت شب/روز (دکمه گوشه صفحه) ================= */
function applyTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeBtn');
  btn.textContent = theme === 'light' ? '🌙' : '☀️';
  btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content = theme === 'light' ? '#eef2f8' : '#0b1020';
  try{ localStorage.setItem(THEME_KEY, theme); }catch(e){}
}
function initTheme(){
  let theme = null;
  try{ theme = localStorage.getItem(THEME_KEY); }catch(e){}
  if(theme !== 'light' && theme !== 'dark'){
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  applyTheme(theme);
}