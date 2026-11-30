/* =========================================================
   commands.js — رندر کارت دستور + حالت مطالعه/ویرایش + کپی + ویرایشگر
   ========================================================= */

import * as state from './state.js';
import { titleBackgroundFor, readableTextOn } from './lists.js';
import { highlightFragment } from './search.js';

/* ---------- DOM refs ---------- */
let rootEl = null;
let overlayEl = null;
let formEl = null;
let dialogTitleEl = null;
let titleInput = null;
let notesInput = null;
let tagsInput = null;
let listsChecklistEl = null;
let envCodeFieldsEl = null;
let closeBtn = null;
let cancelBtn = null;
let addBtn = null;

let editingId = null;

/* =========================================================
   رندر لیست کارت‌ها
   ========================================================= */
export function renderCommands(){
  if(!rootEl) return;
  rootEl.replaceChildren();

  const entries = state.getVisibleEntries();
  const q = state.state.ui.searchQuery.trim();

  if(!state.state.entries.length){
    rootEl.append(emptyState('هنوز دستوری ذخیره نکرده‌ای. با دکمهٔ + یک دستور جدید اضافه کن.'));
    return;
  }
  if(!entries.length){
    rootEl.append(emptyState('نتیجه‌ای برای این جستجو/فیلتر پیدا نشد.'));
    return;
  }

  for(const entry of entries){
    rootEl.append(makeCard(entry, q));
  }
}

function emptyState(text){
  const div = document.createElement('div');
  div.className = 'empty';
  div.textContent = text;
  return div;
}

/* =========================================================
   ساخت یک کارت
   ========================================================= */
function makeCard(entry, query){
  const card = document.createElement('article');
  card.className = 'command-card';
  card.dataset.entryId = entry.id;

  const isOpen = state.state.ui.expandedEntries.has(entry.id);
  if(isOpen) card.classList.add('open');

  /* ---------- نوار عنوان ---------- */
  const title = document.createElement('div');
  title.className = 'command-title';
  title.setAttribute('role', 'button');
  title.setAttribute('tabindex', '0');
  title.setAttribute('aria-expanded', String(isOpen));

  // پس‌زمینهٔ ملایم از فهرست
  const bg = titleBackgroundFor(entry);
  if(bg) title.style.background = bg;

  // متن عنوان (با هایلایت)
  const titleText = document.createElement('span');
  titleText.className = 'title-text';
  titleText.append(highlightFragment(entry.title, query));

  // pill تگ‌ها
  for(const listId of (entry.lists||[])){
    const list = state.getListById(listId);
    if(!list) continue;
    const pill = document.createElement('span');
    pill.className = 'tag-pill';
    pill.textContent = list.name;
    pill.style.background = list.color;
    pill.style.color = readableTextOn(list.color);
    titleText.append(pill);
  }

  // فلش
  const chev = document.createElement('img');
  chev.className = 'chev';
  chev.src = 'assets/icons/chevron-down.svg';
  chev.alt = '';
  chev.onerror = ()=> { chev.remove(); };

  // دکمه‌های ویرایش و حذف (فقط وقتی باز است؟ نه، همیشه)
  const actions = document.createElement('div');
  actions.className = 'command-actions';

  const editBtn = iconButton({
    icon: 'assets/icons/edit.svg',
    label: 'ویرایش',
    fallback: '✎',
    onClick: (e)=>{ e.stopPropagation(); openEditor(entry.id); },
  });

  const delBtn = iconButton({
    icon: 'assets/icons/trash.svg',
    label: 'حذف',
    fallback: '🗑',
    onClick: async (e)=>{
      e.stopPropagation();
      if(!confirm(`دستور «${entry.title}» حذف شود؟`)) return;
      try{ await state.removeEntry(entry.id); }
      catch(err){ alert(err.message || 'حذف انجام نشد.'); }
    },
  });

  actions.append(editBtn, delBtn);

  title.append(titleText, chev, actions);

  // تعامل: باز/بسته
  const toggle = ()=> state.toggleExpanded(entry.id);
  title.addEventListener('click', toggle);
  title.addEventListener('keydown', (e)=>{
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); }
  });

  /* ---------- بدنه ---------- */
  const body = document.createElement('div');
  body.className = 'command-body';

  // برای هر محیطی که کد دارد، یک باکس ترمینال
  const envIds = Object.keys(entry.environments || {});
  if(envIds.length){
    for(const envId of envIds){
      const env = state.getEnvironmentById(envId);
      const code = entry.environments[envId];
      body.append(makeTerminalBlock({
        envName: env ? env.name : envId,
        code,
        query,
      }));
    }
  }else{
    const p = document.createElement('div');
    p.className = 'command-notes';
    p.textContent = 'کدی برای این دستور ثبت نشده.';
    body.append(p);
  }

  // توضیحات
  if(entry.notes && entry.notes.trim()){
    const notes = document.createElement('div');
    notes.className = 'command-notes';
    notes.append(highlightFragment(entry.notes, query));
    body.append(notes);
  }

  card.append(title, body);
  return card;
}

/* ---------- دکمهٔ آیکونی ---------- */
function iconButton({ icon, label, fallback, onClick }){
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'icon-btn small';
  btn.title = label;
  btn.setAttribute('aria-label', label);

  const img = document.createElement('img');
  img.src = icon;
  img.alt = '';
  img.width = 16; img.height = 16;
  img.onerror = ()=>{ img.remove(); btn.textContent = fallback; };
  btn.append(img);

  btn.addEventListener('click', onClick);
  return btn;
}

/* =========================================================
   بلوک ترمینال (شبیه پنجرهٔ ترمینال واقعی)
   ========================================================= */
function makeTerminalBlock({ envName, code, query }){
  const wrap = document.createElement('div');
  wrap.className = 'terminal-block';

  // نوار بالای ترمینال (سه نقطه + نام محیط + کپی)
  const bar = document.createElement('div');
  bar.className = 'terminal-bar';

  const dots = document.createElement('span');
  dots.className = 'dots';
  for(let i=0;i<3;i++){ dots.append(document.createElement('span')); }

  const env = document.createElement('span');
  env.className = 'env-name';
  env.textContent = envName;

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'copy-btn';
  copyBtn.textContent = 'کپی';
  copyBtn.addEventListener('click', ()=> copyToClipboard(code, copyBtn));

  bar.append(dots, env, copyBtn);

  // باکس کد
  const term = document.createElement('div');
  term.className = 'terminal';
  term.setAttribute('tabindex', '0'); // قابل فوکوس برای اسکرول با کیبورد
  term.setAttribute('role', 'region');
  term.setAttribute('aria-label', `کد ${envName}`);

  // شمارهٔ خطوط (محاسبه‌شده)
  const lineCount = code.split('\n').length;
  const lineNumbers = document.createElement('div');
  lineNumbers.className = 'line-numbers';
  lineNumbers.setAttribute('aria-hidden', 'true');
  const numbersText = Array.from({length: lineCount}, (_,i)=> String(i+1)).join('\n');
  lineNumbers.textContent = numbersText;

  const pre = document.createElement('pre');
  pre.append(highlightFragment(code, query));

  term.append(lineNumbers, pre);
  wrap.append(bar, term);
  return wrap;
}

/* =========================================================
   کپی
   ========================================================= */
async function copyToClipboard(text, button){
  try{
    if(navigator.clipboard && window.isSecureContext){
      await navigator.clipboard.writeText(text);
    }else{
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      if(!ok) throw new Error('copy failed');
    }
    const prev = button.textContent;
    button.textContent = 'کپی شد ✓';
    button.classList.add('copied');
    setTimeout(()=>{
      button.textContent = prev;
      button.classList.remove('copied');
    }, 1500);
  }catch(err){
    alert('کپی خودکار در این مرورگر پشتیبانی نشد. کد را دستی انتخاب و کپی کن.');
  }
}

/* =========================================================
   ویرایشگر (افزودن/ویرایش)
   ========================================================= */
function buildEnvCodeFields(selectedCodes){
  envCodeFieldsEl.replaceChildren();

  if(!state.state.environments.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'هیچ محیطی تعریف نشده.';
    envCodeFieldsEl.append(p);
    return;
  }

  for(const env of state.state.environments){
    const field = document.createElement('div');
    field.className = 'env-code-field';

    const label = document.createElement('label');
    label.textContent = env.name;
    label.htmlFor = 'env-code-' + env.id;

    const ta = document.createElement('textarea');
    ta.id = 'env-code-' + env.id;
    ta.dataset.envId = env.id;
    ta.placeholder = `کد برای ${env.name} (اختیاری)...`;
    ta.value = selectedCodes[env.id] || '';
    ta.spellcheck = false;

    field.append(label, ta);
    envCodeFieldsEl.append(field);
  }
}

function buildListsChecklist(selectedIds){
  listsChecklistEl.replaceChildren();
  if(!state.state.lists.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'هنوز فهرستی نساخته‌ای. از «مدیریت فهرست‌ها» بساز.';
    listsChecklistEl.append(p);
    return;
  }
  for(const list of state.state.lists){
    const label = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = list.id;
    cb.checked = selectedIds.includes(list.id);
    label.append(cb, document.createTextNode(list.name));
    listsChecklistEl.append(label);
  }
}

export function openEditor(id = null){
  if(!overlayEl) return;
  editingId = id;

  const entry = id ? state.getEntryById(id) : null;

  dialogTitleEl.textContent = entry ? 'ویرایش دستور' : 'افزودن دستور جدید';
  titleInput.value = entry ? entry.title : '';
  notesInput.value = entry ? (entry.notes || '') : '';
  tagsInput.value = entry ? (entry.tags || []).join(', ') : '';

  const selectedEnvCodes = entry ? { ...entry.environments } : {};
  const selectedLists = entry ? [...(entry.lists||[])] : [];

  buildEnvCodeFields(selectedEnvCodes);
  buildListsChecklist(selectedLists);

  overlayEl.hidden = false;
  overlayEl.classList.add('show');
  document.body.classList.add('no-scroll');
  setTimeout(()=> titleInput.focus(), 60);
}

export function closeEditor(){
  if(!overlayEl) return;
  overlayEl.hidden = true;
  overlayEl.classList.remove('show');
  document.body.classList.remove('no-scroll');
  formEl.reset();
  editingId = null;
}

async function handleSubmit(e){
  e.preventDefault();
  const title = titleInput.value.trim();
  if(!title){ titleInput.focus(); return; }

  // کدها
  const envCodes = {};
  envCodeFieldsEl.querySelectorAll('textarea[data-env-id]').forEach(ta=>{
    const v = ta.value;
    if(v && v.trim()) envCodes[ta.dataset.envId] = v;
  });

  // فهرست‌ها
  const lists = Array.from(listsChecklistEl.querySelectorAll('input[type=checkbox]:checked'))
    .map(cb=> cb.value);

  // تگ‌ها
  const tags = tagsInput.value
    .split(/[,،]/)
    .map(s=> s.trim())
    .filter(Boolean);

  const notes = notesInput.value.trim();

  try{
    if(editingId){
      await state.updateEntry(editingId, { title, notes, environments: envCodes, lists, tags });
    }else{
      await state.addEntry({ title, notes, environments: envCodes, lists, tags });
    }
    closeEditor();
  }catch(err){
    alert(err.message || 'ذخیره انجام نشد.');
  }
}

/* =========================================================
   Init
   ========================================================= */
export function initCommands(){
  rootEl = document.getElementById('commandsRoot');
  overlayEl = document.getElementById('editorOverlay');
  formEl = document.getElementById('entryForm');
  dialogTitleEl = document.getElementById('editorTitle');
  titleInput = document.getElementById('entryTitle');
  notesInput = document.getElementById('entryNotes');
  tagsInput = document.getElementById('entryTags');
  listsChecklistEl = document.getElementById('entryLists');
  envCodeFieldsEl = document.getElementById('envCodeFields');
  closeBtn = document.getElementById('editorClose');
  cancelBtn = document.getElementById('editorCancel');
  addBtn = document.getElementById('addBtn');

  if(formEl) formEl.addEventListener('submit', handleSubmit);
  if(closeBtn) closeBtn.addEventListener('click', closeEditor);
  if(cancelBtn) cancelBtn.addEventListener('click', closeEditor);
  if(addBtn) addBtn.addEventListener('click', ()=> openEditor());
  if(overlayEl){
    overlayEl.addEventListener('click', (e)=>{ if(e.target === overlayEl) closeEditor(); });
  }

  // Esc بستن دیالوگ
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape' && overlayEl && !overlayEl.hidden) closeEditor();
  });

  // اولین رندر
  renderCommands();

  // واکنش به تغییرات
  state.subscribe((_, reason)=>{
    if(reason === 'entries' || reason === 'ui' || reason === 'load' || reason === 'lists' || reason === 'environments'){
      renderCommands();
    }
  });
}