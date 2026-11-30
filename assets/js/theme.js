/* =========================================================
   theme.js — مدیریت تم شب/روز
   - خواندن از localStorage
   - احترام به prefers-color-scheme در اولین بازدید
   - تغییر رنگ نوار وضعیت مرورگر (theme-color)
   - سوییچ تم و اطلاع‌رسانی
   ========================================================= */

const THEME_KEY = 'terminal-commands-theme'; // 'dark' | 'light'

const THEME_COLORS = {
  dark:  '#1c1f24',
  light: '#f4f1ea',
};

/** @type {Set<(theme:'dark'|'light')=>void>} */
const _listeners = new Set();

export function subscribeTheme(fn){
  _listeners.add(fn);
  return ()=> _listeners.delete(fn);
}

function notify(theme){
  for(const fn of _listeners){
    try{ fn(theme); }catch(err){ console.error('theme subscriber error:', err); }
  }
}

/* ---------- Reading current state ---------- */
export function getTheme(){
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'light' ? 'light' : 'dark';
}

/* ---------- Apply ---------- */
export function applyTheme(theme, { persist = true } = {}){
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);

  // به‌روزرسانی theme-color مرورگر (نوار وضعیت موبایل)
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content', THEME_COLORS[next]);

  if(persist){
    try{ localStorage.setItem(THEME_KEY, next); }catch(e){}
  }
  notify(next);
  return next;
}

/* ---------- Toggle ---------- */
export function toggleTheme(){
  const next = getTheme() === 'light' ? 'dark' : 'light';
  return applyTheme(next, { persist: true });
}

/* ---------- Initial setup ---------- */
export function initTheme(){
  let saved = null;
  try{ saved = localStorage.getItem(THEME_KEY); }catch(e){}

  let initial;
  if(saved === 'light' || saved === 'dark'){
    initial = saved;
  }else if(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches){
    initial = 'light';
  }else{
    initial = 'dark';
  }

  // اگر localStorage در دسترس نبود، از prefers استفاده می‌کنیم و ذخیره نمی‌کنیم
  applyTheme(initial, { persist: false });
  return initial;
}

/* ---------- Sync with OS changes (optional) ---------- */
export function watchSystemTheme(){
  if(!window.matchMedia) return ()=>{};
  const mq = window.matchMedia('(prefers-color-scheme: light)');

  const handler = (e)=>{
    // فقط اگر کاربر انتخاب دستی نکرده باشد، تم را با سیستم هماهنگ کن
    let saved = null;
    try{ saved = localStorage.getItem(THEME_KEY); }catch(err){}
    if(saved === 'light' || saved === 'dark') return;
    applyTheme(e.matches ? 'light' : 'dark', { persist: false });
  };

  if(mq.addEventListener) mq.addEventListener('change', handler);
  else if(mq.addListener) mq.addListener(handler);

  return ()=>{
    if(mq.removeEventListener) mq.removeEventListener('change', handler);
    else if(mq.removeListener) mq.removeListener(handler);
  };
}