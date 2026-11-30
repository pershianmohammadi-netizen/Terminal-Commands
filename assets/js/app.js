/* =========================================================
   app.js — راه‌اندازی V5
   اتصال ماژول‌ها، رویدادهای هدر، جستجو، فیلتر، تم، بکاپ
   ========================================================= */

import * as state from './state.js';
import * as db from './db.js';
import * as theme from './theme.js';
import { initEnvironments } from './environments.js';
import { initLists, toggleListsPanel, renderFilterLists } from './lists.js';
import { initCommands } from './commands.js';
import { exportJSON, exportMarkdown, importFile } from './backup.js';

/* ---------- DOM refs ---------- */
const searchInput     = document.getElementById('searchInput');
const searchClear     = document.getElementById('searchClear');
const filterToggle    = document.getElementById('filterToggle');
const filterPanel     = document.getElementById('filterPanel');
const listsBtn        = document.getElementById('listsBtn');
const themeBtn        = document.getElementById('themeBtn');
const backupFileInput = document.getElementById('backupFile');

/* =========================================================
   Boot
   ========================================================= */
async function boot(){
  // 1) تم اول
  theme.initTheme();
  theme.watchSystemTheme();

  // 2) داده‌ها از IndexedDB
  try{
    await state.loadAll();
  }catch(err){
    console.error('DB load error:', err);
    alert('بارگذاری داده‌ها انجام نشد. ممکن است مرورگر از IndexedDB پشتیبانی نکند.');
    return;
  }

  // 3) راه‌اندازی ماژول‌ها
  initEnvironments();
  initLists();
  initCommands();

  // 4) رویدادهای سراسری
  bindHeaderEvents();
  bindSearchEvents();
  bindFilterEvents();
  bindBackupEvents();
  bindKeyboardShortcuts();

  // 5) اولین رندر فیلترها
  renderFilterLists();
}

/* =========================================================
   Header events
   ========================================================= */
function bindHeaderEvents(){
  // تم
  themeBtn?.addEventListener('click', ()=>{
    const next = theme.toggleTheme();
    updateThemeIcon(next);
  });
  updateThemeIcon(theme.getTheme());

  // فیلتر
  filterToggle?.addEventListener('click', ()=>{
    const isOpen = !filterPanel.classList.contains('hidden');
    const willOpen = !isOpen;
    filterPanel.classList.toggle('hidden', !willOpen);
    filterPanel.setAttribute('aria-hidden', String(!willOpen));
    filterToggle.setAttribute('aria-expanded', String(willOpen));
  });

  // پنل فهرست‌ها
  listsBtn?.addEventListener('click', ()=>{
    toggleListsPanel();
  });
}

/* آیکون تم */
function updateThemeIcon(currentTheme){
  if(!themeBtn) return;
  const img = themeBtn.querySelector('img');
  if(!img) return;
  img.src = currentTheme === 'light'
    ? 'assets/icons/sun.svg'
    : 'assets/icons/moon.svg';
  themeBtn.setAttribute('aria-label', currentTheme === 'light' ? 'حالت تاریک' : 'حالت روشن');
  themeBtn.title = currentTheme === 'light' ? 'حالت تاریک' : 'حالت روشن';
}

/* =========================================================
   Search
   ========================================================= */
function bindSearchEvents(){
  if(!searchInput) return;

  searchInput.addEventListener('input', ()=>{
    const q = searchInput.value;
    state.setSearchQuery(q);
    toggleSearchClear(q);
  });

  searchClear?.addEventListener('click', ()=>{
    searchInput.value = '';
    state.setSearchQuery('');
    toggleSearchClear('');
    searchInput.focus();
  });
}

function toggleSearchClear(q){
  if(!searchClear) return;
  searchClear.classList.toggle('hidden', !q);
}

/* =========================================================
   Filters (tags) — چیپس‌های فهرست در lists.js مدیریت می‌شوند
   ========================================================= */
function bindFilterEvents(){
  const tagsEl = document.getElementById('filterTags');
  if(!tagsEl) return;

  // اولین رندر تگ‌ها
  renderTags(tagsEl);

  // با هر تغییر، تگ‌ها دوباره رندر شوند
  state.subscribe((_, reason)=>{
    if(reason === 'entries' || reason === 'ui' || reason === 'load'){
      renderTags(tagsEl);
      // اگر همهٔ تگ‌های انتخابی دیگر وجود ندارند، پاک شوند
      const allTags = new Set(state.getAllTags());
      state.state.ui.activeTags = state.state.ui.activeTags.filter(t=> allTags.has(t));
    }
  });
}

function renderTags(container){
  container.replaceChildren();
  const allTags = state.getAllTags();
  if(!allTags.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.fontSize = '.8rem';
    p.textContent = 'هنوز تگی اضافه نشده.';
    container.append(p);
    return;
  }
  const active = new Set(state.state.ui.activeTags);
  for(const tag of allTags){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (active.has(tag) ? ' active' : '');

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = '#' + tag;
    btn.append(label);

    btn.addEventListener('click', ()=> state.toggleActiveTag(tag));
    container.append(btn);
  }
}

/* =========================================================
   Backup
   ========================================================= */
function bindBackupEvents(){
  const jsonBtn = document.getElementById('exportJsonBtn');
  const mdBtn   = document.getElementById('exportMdBtn');
  const importBtn = document.getElementById('importBtn');
  const fileInput = document.getElementById('backupFile');

  jsonBtn?.addEventListener('click', exportJSON);
  mdBtn?.addEventListener('click', exportMarkdown);

  importBtn?.addEventListener('click', ()=>{
    fileInput?.click();
  });

  fileInput?.addEventListener('change', async (e)=>{
    const file = e.target.files?.[0];
    if(!file) return;

    // انتخاب حالت
    const mode = await chooseImportMode();
    if(!mode){ e.target.value = ''; return; }

    try{
      const result = await importFile(file, mode);
      if(result && !result.cancelled){
        alert(`بکاپ با موفقیت ${mode === 'replace' ? 'جایگزین' : 'ادغام'} شد.\n` +
              `${result.entries} دستور، ${result.lists} فهرست، ${result.environments} محیط.`);
      }
    }catch(err){
      alert(err.message || 'ایمپورت انجام نشد.');
    }finally{
      e.target.value = '';
    }
  });
}

/**
 * انتخاب حالت ایمپورت با یک دیالوگ کوچک.
 * @returns {Promise<'replace'|'merge'|null>}
 */
function chooseImportMode(){
  return new Promise(resolve=>{
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.style.zIndex = '40';

    const dialog = document.createElement('div');
    dialog.className = 'dialog';
    dialog.style.maxWidth = '420px';

    const h = document.createElement('h2');
    h.textContent = 'نحوهٔ وارد کردن بکاپ';
    h.style.fontSize = '1rem';

    const p = document.createElement('p');
    p.className = 'muted';
    p.style.fontSize = '.85rem';
    p.style.margin = '0 0 10px';
    p.textContent = 'محتوای فعلی جایگزین شود یا با بکاپ ادغام شود؟';

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';

    const replaceBtn = document.createElement('button');
    replaceBtn.className = 'btn danger';
    replaceBtn.textContent = 'جایگزینی';
    replaceBtn.addEventListener('click', ()=>{ cleanup(); resolve('replace'); });

    const mergeBtn = document.createElement('button');
    mergeBtn.className = 'btn primary';
    mergeBtn.textContent = 'ادغام';
    mergeBtn.addEventListener('click', ()=>{ cleanup(); resolve('merge'); });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn';
    cancelBtn.textContent = 'انصراف';
    cancelBtn.addEventListener('click', ()=>{ cleanup(); resolve(null); });

    actions.append(mergeBtn, replaceBtn, cancelBtn);
    dialog.append(h, p, actions);
    overlay.append(dialog);
    document.body.append(overlay);

    function cleanup(){
      overlay.remove();
    }
    overlay.addEventListener('click', (e)=>{ if(e.target === overlay){ cleanup(); resolve(null); } });
  });
}

/* =========================================================
   Keyboard shortcuts
   ========================================================= */
function bindKeyboardShortcuts(){
  document.addEventListener('keydown', (e)=>{
    const tag = (e.target?.tagName || '').toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;

    // Ctrl/Cmd + K → جستجو
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'){
      e.preventDefault();
      searchInput?.focus();
      searchInput?.select();
      return;
    }
    // "/" → جستجو (اگر در فیلد نیستیم)
    if(e.key === '/' && !isTyping){
      e.preventDefault();
      searchInput?.focus();
      return;
    }
  });
}

/* =========================================================
   Go
   ========================================================= */
if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', boot);
}else{
  boot();
}