/* ================= storage.js — نگهداری state و localStorage ================= */
const STORAGE_KEY = 'termux-command-notebook-v2';
const THEME_KEY   = 'termux-command-notebook-theme';
const PALETTE = ['#70d6b1','#6fb1ff','#f6b26b','#c88bff','#ff8aa8','#7fd47f','#ffd166','#5fd4d0'];

let state = null;          /* توسط app.js مقداردهی می‌شود */
let activeFilter = 'all';  /* 'all' | 'none' | listId */
let searchQuery = '';

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
function pickColor(i){ return PALETTE[i % PALETTE.length]; }

function relativeLuminance(hex){
  const h = hex.replace('#','');
  const v = h.length===3 ? h.split('').map(c=>c+c).join('') : h;
  const rgb = [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(c=> c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4));
  return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
}
function readableTextOn(hex){ return relativeLuminance(hex) > 0.55 ? '#0a1a14' : '#ffffff'; }

/* فهرست‌های اولیه — چیدمان مطابق فایل نمونه (۴ بخش).
   ⚠️ تا تأیید نهایی لیست termux lab، همین‌ها پیش‌فرض‌اند. فقط نام/رنگ؛ بدون دستور پیش‌فرض. */
const DEFAULT_LISTS = [
  { id:'list-daily',   name:'دستورات ضروری و روزمره', color:'#70d6b1' },
  { id:'list-apps',    name:'مدیریت نرم‌افزارها',      color:'#6fb1ff' },
  { id:'list-system',  name:'بررسی و مدیریت سیستم',   color:'#f6b26b' },
  { id:'list-files',   name:'مدیریت پیشرفته فایل‌ها',  color:'#c88bff' }
];

function defaultState(){
  return { version:2, lists: DEFAULT_LISTS.map(l=>({...l})), entries:[] };
}
function sanitizeEntry(x, idx){
  if(!x || typeof x.title!=='string' || typeof x.code!=='string') return null;
  const lists = Array.isArray(x.lists) ? x.lists.filter(l=>typeof l==='string') : [];
  return { id:String(x.id || ('entry-'+Date.now()+'-'+idx)), title:x.title, code:x.code, lists };
}
function loadState(){
  try{
    const saved = localStorage.getItem(STORAGE_KEY);
    if(saved !== null){
      const parsed = JSON.parse(saved);
      if(parsed && parsed.version === 2 && Array.isArray(parsed.lists) && Array.isArray(parsed.entries)){
        const lists = parsed.lists.filter(l=>l && typeof l.name==='string')
          .map((l,i)=>({ id:String(l.id||('list-'+i)), name:l.name, color: typeof l.color==='string'?l.color:pickColor(i) }));
        const entries = parsed.entries.map(sanitizeEntry).filter(Boolean);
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
  catch(e){ alert('ذخیره‌سازی انجام نشد. ممکن است حافظه مرورگر پر یا غیرفعال باشد.'); }
}