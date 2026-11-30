/* =========================================================
   lists.js — مدیریت فهرست‌ها
   - پنل مدیریت (افزودن، تغییر نام، تغییر رنگ، حذف)
   - چیپس‌های فیلتر فهرست‌ها
   - هم‌رنگ‌سازی کارت‌ها و آیکون‌ها
   ========================================================= */

import * as state from './state.js';

/* ---------- DOM refs ---------- */
let panelEl = null;       // #listsPanel
let panelListEl = null;   // #listsList
let formEl = null;        // #newListForm
let inputEl = null;       // #newListName
let closeBtn = null;      // #listsClose
let filterListsEl = null; // #filterLists

/* =========================================================
   رنگ ملایم برای نوار عنوان (نه خالص)
   رنگ خالص فهرست را با آلفا پایین برمی‌گرداند
   ========================================================= */
export function softenColor(hex, alpha = 0.18){
  const rgb = hexToRgb(hex);
  if(!rgb) return hex;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function hexToRgb(hex){
  if(typeof hex !== 'string') return null;
  let h = hex.trim().replace('#','');
  if(h.length === 3) h = h.split('').map(c=>c+c).join('');
  if(h.length !== 6) return null;
  const num = parseInt(h,16);
  if(Number.isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/** روشنایی نسبی برای انتخاب رنگ متن */
export function relativeLuminance(hex){
  const rgb = hexToRgb(hex);
  if(!rgb) return 0;
  const channel = c => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

/** رنگ متن خوانا روی پس‌زمینه (برای pill تگ) */
export function readableTextOn(hex){
  return relativeLuminance(hex) > 0.55 ? '#111111' : '#ffffff';
}

/**
 * پس‌زمینهٔ نوار عنوان یک دستور بر اساس فهرست‌هایش
 * - بدون فهرست: پس‌زمینهٔ پنل
 * - یک فهرست: رنگ ملایم همان فهرست
 * - چند فهرست: گرادیان ملایم از رنگ‌ها
 */
export function titleBackgroundFor(entry){
  const listObjs = (entry.lists||[])
    .map(id => state.getListById(id))
    .filter(Boolean);

  if(!listObjs.length) return null;
  if(listObjs.length === 1){
    return softenColor(listObjs[0].color, 0.22);
  }
  const stops = listObjs.slice(0,3).map(l => softenColor(l.color, 0.25));
  return `linear-gradient(110deg, ${stops.join(', ')})`;
}

/* =========================================================
   رندر پنل مدیریت فهرست‌ها
   ========================================================= */
export function renderListsPanel(){
  if(!panelListEl) return;
  panelListEl.replaceChildren();

  if(!state.state.lists.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'هنوز فهرستی نساخته‌ای.';
    panelListEl.append(p);
    return;
  }

  for(const list of state.state.lists){
    panelListEl.append(makeListRow(list));
  }
}

function makeListRow(list){
  const row = document.createElement('div');
  row.className = 'list-row';

  // نقطهٔ رنگ
  const dot = document.createElement('span');
  dot.className = 'color-dot';
  dot.style.background = list.color;

  // نام
  const name = document.createElement('span');
  name.className = 'name';
  name.append(dot, document.createTextNode(list.name));

  // دکمهٔ ویرایش (مداد)
  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'icon-btn small';
  editBtn.title = 'ویرایش';
  editBtn.setAttribute('aria-label', 'ویرایش فهرست');
  const editIcon = document.createElement('img');
  editIcon.src = 'assets/icons/edit.svg';
  editIcon.alt = '';
  editIcon.width = 16; editIcon.height = 16;
  editIcon.onerror = ()=> { editIcon.remove(); editBtn.textContent = '✎'; };
  editBtn.append(editIcon);
  editBtn.addEventListener('click', ()=> openListEditor(list, row, name));

  // دکمهٔ حذف (سطل)
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'icon-btn small';
  delBtn.title = 'حذف';
  delBtn.setAttribute('aria-label', 'حذف فهرست');
  const delIcon = document.createElement('img');
  delIcon.src = 'assets/icons/trash.svg';
  delIcon.alt = '';
  delIcon.width = 16; delIcon.height = 16;
  delIcon.onerror = ()=> { delIcon.remove(); delBtn.textContent = '🗑'; };
  delBtn.append(delIcon);
  delBtn.addEventListener('click', async ()=>{
    if(!confirm(`فهرست «${list.name}» حذف شود؟ دستورها حذف نمی‌شوند ولی از این فهرست خارج می‌شوند.`)) return;
    try{ await state.removeList(list.id); }
    catch(err){ alert(err.message || 'حذف انجام نشد.'); }
  });

  row.append(name, editBtn, delBtn);
  return row;
}

/* ---------- ویرایش درجا: نام + رنگ ---------- */
function openListEditor(list, row, nameSpan){
  row.replaceChildren();

  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.value = list.color;
  colorInput.style.cssText = 'width:34px;height:30px;border:1px solid var(--border);border-radius:8px;background:transparent;padding:0;cursor:pointer;flex-shrink:0';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.value = list.name;
  nameInput.maxLength = 60;

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn primary';
  saveBtn.textContent = 'ذخیره';
  saveBtn.style.padding = '6px 12px';
  saveBtn.style.fontSize = '.82rem';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn ghost';
  cancelBtn.textContent = 'انصراف';
  cancelBtn.style.padding = '6px 12px';
  cancelBtn.style.fontSize = '.82rem';

  row.append(colorInput, nameInput, saveBtn, cancelBtn);
  nameInput.focus();
  nameInput.select();

  const doSave = async ()=>{
    const v = nameInput.value.trim();
    if(!v){ nameInput.focus(); return; }
    try{
      await state.updateList(list.id, { name: v, color: colorInput.value });
    }catch(err){ alert(err.message || 'ذخیره انجام نشد.'); }
  };

  saveBtn.addEventListener('click', doSave);
  nameInput.addEventListener('keydown', (e)=>{
    if(e.key === 'Enter'){ e.preventDefault(); doSave(); }
    if(e.key === 'Escape'){ renderListsPanel(); }
  });
  cancelBtn.addEventListener('click', ()=> renderListsPanel());
}

/* =========================================================
   چیپس‌های فیلتر فهرست‌ها
   ========================================================= */
export function renderFilterLists(){
  if(!filterListsEl) return;
  filterListsEl.replaceChildren();

  filterListsEl.append(makeFilterChip({
    id: 'all',
    label: 'همه',
    color: null,
    active: state.state.ui.activeList === 'all',
  }));

  for(const list of state.state.lists){
    filterListsEl.append(makeFilterChip({
      id: list.id,
      label: list.name,
      color: list.color,
      active: state.state.ui.activeList === list.id,
    }));
  }

  filterListsEl.append(makeFilterChip({
    id: 'none',
    label: 'بدون فهرست',
    color: null,
    active: state.state.ui.activeList === 'none',
  }));
}

function makeFilterChip({ id, label, color, active }){
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'chip' + (active ? ' active' : '');
  btn.dataset.listId = id;

  if(color){
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = color;
    btn.append(dot);
  }

  const lbl = document.createElement('span');
  lbl.className = 'label';
  lbl.textContent = label;
  btn.append(lbl);

  // تعداد
  const count = countEntriesForList(id);
  if(count > 0){
    const c = document.createElement('span');
    c.className = 'count';
    c.textContent = String(count);
    btn.append(c);
  }

  btn.addEventListener('click', ()=>{
    if(state.state.ui.activeList === id) return;
    state.setActiveList(id);
  });

  return btn;
}

function countEntriesForList(listId){
  const entries = state.state.entries;
  if(listId === 'all') return entries.length;
  if(listId === 'none') return entries.filter(e=> !(e.lists||[]).length).length;
  return entries.filter(e=> (e.lists||[]).includes(listId)).length;
}

/* =========================================================
   افزودن فهرست جدید
   ========================================================= */
async function handleAddList(e){
  if(e) e.preventDefault();
  if(!inputEl) return;
  const name = inputEl.value.trim();
  if(!name) return;
  try{
    const list = await state.addList({ name });
    inputEl.value = '';
    inputEl.focus();
    state.setActiveList(list.id);
  }catch(err){
    alert(err.message || 'افزودن فهرست انجام نشد.');
  }
}

/* =========================================================
   باز/بسته کردن پنل
   ========================================================= */
export function toggleListsPanel(forceOpen){
  if(!panelEl) return;
  const shouldOpen = typeof forceOpen === 'boolean'
    ? forceOpen
    : panelEl.classList.contains('hidden');
  panelEl.classList.toggle('hidden', !shouldOpen);
  panelEl.setAttribute('aria-hidden', String(!shouldOpen));
  if(shouldOpen) inputEl?.focus();
}

/* =========================================================
   Init
   ========================================================= */
export function initLists(){
  panelEl      = document.getElementById('listsPanel');
  panelListEl  = document.getElementById('listsList');
  formEl       = document.getElementById('newListForm');
  inputEl      = document.getElementById('newListName');
  closeBtn     = document.getElementById('listsClose');
  filterListsEl= document.getElementById('filterLists');

  if(formEl) formEl.addEventListener('submit', handleAddList);
  if(closeBtn) closeBtn.addEventListener('click', ()=> toggleListsPanel(false));

  // اولین رندر
  renderListsPanel();
  renderFilterLists();

  // واکنش به تغییرات state
  state.subscribe((_, reason)=>{
    if(reason === 'lists' || reason === 'entries' || reason === 'load'){
      renderListsPanel();
    }
    if(reason === 'lists' || reason === 'entries' || reason === 'ui' || reason === 'load'){
      renderFilterLists();
    }
  });
}