/* =========================================================
   state.js — مدل دادهٔ مرکزی V5
   لود از IndexedDB، نگه‌داری در حافظه، ذخیره، و subscription
   ========================================================= */

import * as db from './db.js';

/* ---------- Central state ---------- */
export const state = {
  environments: [],   // [{id,name,icon,order,builtin}]
  lists: [],          // [{id,name,color,order}]
  entries: [],        // [{id,title,notes,environments:{envId:code},lists:[],tags:[],createdAt,updatedAt}]

  // UI state (غیرذخیره‌ای، فقط برای رندر)
  ui: {
    activeEnvironment: 'all',   // 'all' یا envId
    activeList: 'all',          // 'all' | 'none' | listId
    activeTags: [],             // [tagName]
    searchQuery: '',
    expandedEntries: new Set(), // id های بازشده
  },

  ready: false,       // آیا لود اولیه انجام شد؟
};

/* ---------- Subscriptions ---------- */
const _listeners = new Set();

/**
 * یک تابع رندر ثبت می‌کند. هر بار state تغییر کند صدا زده می‌شود.
 * @param {(state:object)=>void} fn
 * @returns {()=>void} unsubscribe
 */
export function subscribe(fn){
  _listeners.add(fn);
  return ()=> _listeners.delete(fn);
}

export function notify(reason = 'update'){
  for(const fn of _listeners){
    try{ fn(state, reason); }
    catch(err){ console.error('subscriber error:', err); }
  }
}

/* ---------- Initial load ---------- */
export async function loadAll(){
  const [environments, lists, entries] = await Promise.all([
    db.getAllEnvironments(),
    db.getAllLists(),
    db.getAllEntries(),
  ]);
  state.environments = environments;
  state.lists = lists;
  state.entries = entries;
  state.ready = true;
  notify('load');
  return state;
}

/* =========================================================
   Environments
   ========================================================= */
export async function addEnvironment({ name, icon = '' }){
  if(!name || !name.trim()) throw new Error('نام محیط لازم است.');
  const order = state.environments.length;
  const env = {
    id: db.uid(),
    name: name.trim(),
    icon: icon.trim(),
    order,
    builtin: false,
  };
  await db.putEnvironment(env);
  state.environments.push(env);
  notify('environments');
  return env;
}

export async function updateEnvironment(id, patch){
  const env = state.environments.find(e=>e.id===id);
  if(!env) return null;
  Object.assign(env, patch);
  await db.putEnvironment(env);
  notify('environments');
  return env;
}

export async function removeEnvironment(id){
  // محیط‌های builtin قابل حذف نیستند
  const env = state.environments.find(e=>e.id===id);
  if(!env) return;
  if(env.builtin) throw new Error('محیط‌های پیش‌فرض قابل حذف نیستند.');

  // حذف کدهای مرتبط از دستورها
  for(const entry of state.entries){
    if(entry.environments && id in entry.environments){
      delete entry.environments[id];
      entry.updatedAt = db.now();
      await db.putEntry(entry);
    }
  }

  await db.deleteEnvironment(id);
  state.environments = state.environments.filter(e=>e.id!==id);
  if(state.ui.activeEnvironment === id) state.ui.activeEnvironment = 'all';
  notify('environments');
}

/* =========================================================
   Lists (فهرست‌ها)
   ========================================================= */
const LIST_COLORS = [
  '#f6b26b', // نارنجی
  '#6fb1ff', // آبی
  '#c88bff', // بنفش
  '#70d6b1', // سبز
  '#ff8aa8', // صورتی
  '#ffd166', // زرد
  '#7fd47f', // سبز روشن
  '#5fd4d0', // فیروزه‌ای
];

export function pickListColor(){
  const used = new Set(state.lists.map(l=>l.color));
  for(const c of LIST_COLORS){ if(!used.has(c)) return c; }
  return LIST_COLORS[state.lists.length % LIST_COLORS.length];
}

export async function addList({ name, color }){
  if(!name || !name.trim()) throw new Error('نام فهرست لازم است.');
  if(state.lists.some(l=>l.name.trim() === name.trim()))
    throw new Error('این نام فهرست قبلاً استفاده شده.');

  const list = {
    id: db.uid(),
    name: name.trim(),
    color: color || pickListColor(),
    order: state.lists.length,
  };
  await db.putList(list);
  state.lists.push(list);
  notify('lists');
  return list;
}

export async function updateList(id, patch){
  const list = state.lists.find(l=>l.id===id);
  if(!list) return null;
  Object.assign(list, patch);
  await db.putList(list);
  notify('lists');
  return list;
}

export async function removeList(id){
  await db.deleteList(id);
  state.lists = state.lists.filter(l=>l.id!==id);

  // حذف از دستورها
  for(const entry of state.entries){
    if(Array.isArray(entry.lists) && entry.lists.includes(id)){
      entry.lists = entry.lists.filter(x=>x!==id);
      entry.updatedAt = db.now();
      await db.putEntry(entry);
    }
  }

  if(state.ui.activeList === id) state.ui.activeList = 'all';
  notify('lists');
}

/* =========================================================
   Entries (دستورات)
   ========================================================= */
export async function addEntry({
  title,
  notes = '',
  environments = {},   // { envId: code }
  lists = [],
  tags = [],
}){
  if(!title || !title.trim()) throw new Error('عنوان لازم است.');
  if(!hasAnyCode(environments)) throw new Error('حداقل یک کد برای یک محیط لازم است.');

  const t = db.now();
  const entry = {
    id: db.uid(),
    title: title.trim(),
    notes: notes.trim(),
    environments: cleanEnvCodes(environments),
    lists: Array.isArray(lists) ? [...new Set(lists)] : [],
    tags: Array.isArray(tags) ? [...new Set(tags.map(t=>t.trim()).filter(Boolean))] : [],
    createdAt: t,
    updatedAt: t,
  };
  await db.putEntry(entry);
  state.entries.unshift(entry);
  notify('entries');
  return entry;
}

export async function updateEntry(id, patch){
  const entry = state.entries.find(e=>e.id===id);
  if(!entry) return null;

  if(patch.title !== undefined) entry.title = String(patch.title).trim();
  if(patch.notes !== undefined) entry.notes = String(patch.notes).trim();
  if(patch.environments !== undefined) entry.environments = cleanEnvCodes(patch.environments);
  if(patch.lists !== undefined) entry.lists = [...new Set(patch.lists)];
  if(patch.tags !== undefined) entry.tags = [...new Set(patch.tags.map(t=>t.trim()).filter(Boolean))];
  entry.updatedAt = db.now();

  await db.putEntry(entry);
  notify('entries');
  return entry;
}

export async function removeEntry(id){
  await db.deleteEntry(id);
  state.entries = state.entries.filter(e=>e.id!==id);
  state.ui.expandedEntries.delete(id);
  notify('entries');
}

/* =========================================================
   Helpers — codes & tags
   ========================================================= */
function cleanEnvCodes(map){
  const out = {};
  if(!map || typeof map !== 'object') return out;
  for(const [k,v] of Object.entries(map)){
    if(typeof v === 'string' && v.trim()) out[k] = v;
  }
  return out;
}
function hasAnyCode(map){
  if(!map || typeof map !== 'object') return false;
  return Object.values(map).some(v => typeof v === 'string' && v.trim());
}

export function getAllTags(){
  const set = new Set();
  for(const e of state.entries){
    for(const t of (e.tags||[])) set.add(t);
  }
  return [...set].sort((a,b)=> a.localeCompare(b, 'fa'));
}

/* =========================================================
   Derived queries (فیلتر + جستجو)
   ========================================================= */
import { matchesQuery } from './search.js';

export function getVisibleEntries(){
  const { activeEnvironment, activeList, activeTags, searchQuery } = state.ui;
  const q = searchQuery.trim();

  return state.entries
    .filter(entry=>{
      // محیط
      if(activeEnvironment !== 'all'){
        if(!entry.environments || !entry.environments[activeEnvironment]) return false;
      }
      // فهرست
      if(activeList === 'none'){
        if((entry.lists||[]).length) return false;
      } else if(activeList !== 'all'){
        if(!(entry.lists||[]).includes(activeList)) return false;
      }
      // تگ‌ها (همه باید باشند)
      if(activeTags.length){
        const entryTags = new Set(entry.tags||[]);
        if(!activeTags.every(t=> entryTags.has(t))) return false;
      }
      // جستجو (پیشوندی از ابتدای کلمات)
      if(q && !matchesQuery(entry, q)) return false;
      return true;
    })
    .sort((a,b)=> (b.updatedAt||0) - (a.updatedAt||0));
}

/* =========================================================
   UI setters (بدون ذخیره در DB)
   ========================================================= */
export function setSearchQuery(q){
  state.ui.searchQuery = q;
  notify('ui');
}
export function setActiveEnvironment(envId){
  state.ui.activeEnvironment = envId;
  notify('ui');
}
export function setActiveList(listId){
  state.ui.activeList = listId;
  notify('ui');
}
export function toggleActiveTag(tag){
  const set = new Set(state.ui.activeTags);
  if(set.has(tag)) set.delete(tag); else set.add(tag);
  state.ui.activeTags = [...set];
  notify('ui');
}
export function clearFilters(){
  state.ui.activeEnvironment = 'all';
  state.ui.activeList = 'all';
  state.ui.activeTags = [];
  state.ui.searchQuery = '';
  notify('ui');
}
export function toggleExpanded(id){
  if(state.ui.expandedEntries.has(id)) state.ui.expandedEntries.delete(id);
  else state.ui.expandedEntries.add(id);
  notify('ui');
}
export function setExpanded(id, open){
  if(open) state.ui.expandedEntries.add(id);
  else state.ui.expandedEntries.delete(id);
  notify('ui');
}

/* =========================================================
   Utility lookups
   ========================================================= */
export function getListById(id){
  return state.lists.find(l=>l.id===id) || null;
}
export function getEnvironmentById(id){
  return state.environments.find(e=>e.id===id) || null;
}
export function getEntryById(id){
  return state.entries.find(e=>e.id===id) || null;
}