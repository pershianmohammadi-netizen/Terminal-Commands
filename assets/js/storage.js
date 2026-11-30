/* ================= storage.js — نگهداری state و localStorage ================= */
const STORAGE_KEY = 'termux-command-notebook-v2';
const THEME_KEY   = 'termux-command-notebook-theme';
const PALETTE = ['#2dd4bf','#60a5fa','#fb923c','#c084fc','#f472b6','#a3e635','#facc15','#38bdf8'];

/* عنوان دستورهای نمونه‌ای که قبلاً به‌صورت پیش‌فرض ذخیره می‌شدند؛ هنگام بارگذاری حذف می‌شوند */
const LEGACY_SAMPLE_TITLES = ['به‌روزرسانی ترموکس','نصب ابزارهای پایه','بررسی نسخه Git'];
const stripNumbering = s => String(s).replace(/^[۰-۹0-9]+[.)]\s*/, '').trim();

let state = null;          /* توسط app.js مقداردهی می‌شود */
let activeFilter = 'all';  /* 'all' | 'none' | listId */
let searchQuery = '';

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
function pickColor(i){ return PALETTE[i % PALETTE.length]; }
function safeColor(c, i){ return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : pickColor(i || 0); }

function relativeLuminance(hex){
  const h = hex.replace('#','');
  const v = h.length===3 ? h.split('').map(c=>c+c).join('') : h;
  const rgb = [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(c=> c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4));
  return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
}
/* رنگ متن (سفید یا تیره) با بیشترین کنتراست روی لومینانس داده‌شده */
function readableOnLuminance(L){
  const whiteContrast = 1.05 / (L + 0.05);
  const darkContrast  = (L + 0.05) / 0.057;
  return whiteContrast > darkContrast ? '#ffffff' : '#0c1512';
}
function readableTextOn(hex){ return readableOnLuminance(relativeLuminance(hex)); }

/* فهرست‌های اولیه (فقط نام و رنگ — بدون هیچ دستور پیش‌فرض) */
const DEFAULT_LISTS = [
  { id:'list-daily',   name:'دستورات ضروری و روزمره', color:PALETTE[0] },
  { id:'list-apps',    name:'مدیریت نرم‌افزارها',      color:PALETTE[1] },
  { id:'list-system',  name:'بررسی و مدیریت سیستم',   color:PALETTE[2] },
  { id:'list-files',   name:'مدیریت پیشرفته فایل‌ها',  color:PALETTE[3] }
];

function defaultState(){
  return { version:2, lists: DEFAULT_LISTS.map(l=>({...l})), entries:[] };
}
function sanitizeList(l, i){
  if(!l || typeof l.name !== 'string' || !l.name.trim()) return null;
  return { id:String(l.id || ('list-'+i)), name:l.name.trim(), color:safeColor(l.color, i) };
}
function sanitizeEntry(x, idx){
  if(!x || typeof x.title !== 'string' || typeof x.code !== 'string') return null;

  const lists = Array.isArray(x.lists)
    ? x.lists.filter(l => typeof l === 'string')
    : [];

  return {
    id: String(x.id || ('entry-' + Date.now() + '-' + idx)),
    title: x.title,
    description: typeof x.description === 'string' ? x.description : '',
    code: x.code,
    lists
  };
}
function loadState(){
  try{
    const saved = localStorage.getItem(STORAGE_KEY);
    if(saved !== null){
      const parsed = JSON.parse(saved);
      if(parsed && parsed.version === 2 && Array.isArray(parsed.lists) && Array.isArray(parsed.entries)){
        const lists = parsed.lists.map(sanitizeList).filter(Boolean);
        const entries = parsed.entries.map(sanitizeEntry).filter(Boolean)
          .filter(e => !LEGACY_SAMPLE_TITLES.includes(stripNumbering(e.title)));
        return { version:2, lists, entries };
      }
    }
    const fresh = defaultState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }catch(e){ return defaultState(); }
}
function persist(){
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch(e){ toast('ذخیره‌سازی انجام نشد؛ حافظه مرورگر پر یا غیرفعال است.'); }
}

function toast(msg){
  const t = document.getElementById('toast');
  if(!t){ return; }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>t.classList.remove('show'), 2800);
}
