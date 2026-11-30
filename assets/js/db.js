/* =========================================================
   db.js — IndexedDB wrapper برای V5
   اسکیمای ذخیره‌سازی: environments, lists, entries
   ========================================================= */

const DB_NAME = 'terminal-commands';
const DB_VERSION = 1;

let _dbPromise = null;

/* ---------- Open / upgrade ---------- */
function openDB(){
  if(_dbPromise) return _dbPromise;

  _dbPromise = new Promise((resolve, reject)=>{
    if(!('indexedDB' in window)){
      reject(new Error('IndexedDB در این مرورگر پشتیبانی نمی‌شود.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event)=>{
      const db = req.result;
      const oldVersion = event.oldVersion;

      // environments: { id, name, icon, order, builtin }
      if(!db.objectStoreNames.contains('environments')){
        const s = db.createObjectStore('environments', { keyPath: 'id' });
        s.createIndex('order', 'order', { unique: false });
      }

      // lists: { id, name, color, order }
      if(!db.objectStoreNames.contains('lists')){
        const s = db.createObjectStore('lists', { keyPath: 'id' });
        s.createIndex('order', 'order', { unique: false });
      }

      // entries: { id, title, notes, environments:{envId:code}, lists:[], tags:[], createdAt, updatedAt }
      if(!db.objectStoreNames.contains('entries')){
        const s = db.createObjectStore('entries', { keyPath: 'id' });
        s.createIndex('updatedAt', 'updatedAt', { unique: false });
        s.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // meta: { key, value } — برای تنظیمات و مهاجرت
      if(!db.objectStoreNames.contains('meta')){
        db.createObjectStore('meta', { keyPath: 'key' });
      }

      // seed اولیه فقط در نصب تازه
      if(oldVersion === 0){
        seedDefaults(db);
      }
    };

    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=> reject(req.error || new Error('خطا در باز کردن پایگاه داده.'));
    req.onblocked = ()=> reject(new Error('پایگاه داده در تب دیگر باز است. لطفاً تب‌های دیگر را ببند.'));
  });

  return _dbPromise;
}

/* ---------- Seed defaults ---------- */
function seedDefaults(db){
  const tx = db.transaction(['environments','lists'], 'readwrite');

  const envStore = tx.objectStore('environments');
  const listStore = tx.objectStore('lists');

  const envs = [
    { id:'env-termux',     name:'Termux',     icon:'assets/icons/env-termux.svg',     order:0, builtin:true },
    { id:'env-powershell', name:'PowerShell', icon:'assets/icons/env-powershell.svg', order:1, builtin:true },
    { id:'env-cmd',        name:'CMD',        icon:'assets/icons/env-cmd.svg',        order:2, builtin:true },
    { id:'env-bash',       name:'Bash',       icon:'assets/icons/env-bash.svg',       order:3, builtin:true },
  ];

  const lists = [
    { id:'list-system', name:'بررسی و مدیریت سیستم', color:'#f6b26b', order:0 },
    { id:'list-network', name:'شبکه',                color:'#6fb1ff', order:1 },
    { id:'list-dev',    name:'توسعه',                color:'#c88bff', order:2 },
  ];

  envs.forEach(e => envStore.put(e));
  lists.forEach(l => listStore.put(l));
}

/* ---------- Generic helpers ---------- */
async function tx(storeNames, mode, fn){
  const db = await openDB();
  return new Promise((resolve, reject)=>{
    const transaction = db.transaction(storeNames, mode);
    let result;
    transaction.oncomplete = ()=> resolve(result);
    transaction.onerror = ()=> reject(transaction.error);
    transaction.onabort = ()=> reject(transaction.error || new Error('تراکنش لغو شد.'));
    try{
      result = fn(transaction);
    }catch(err){
      try{ transaction.abort(); }catch(e){}
      reject(err);
    }
  });
}

function reqToPromise(req){
  return new Promise((resolve, reject)=>{
    req.onsuccess = ()=> resolve(req.result);
    req.onerror = ()=> reject(req.error);
  });
}

/* ---------- Meta ---------- */
export async function getMeta(key){
  const db = await openDB();
  const transaction = db.transaction('meta', 'readonly');
  const store = transaction.objectStore('meta');
  const row = await reqToPromise(store.get(key));
  return row ? row.value : undefined;
}

export async function setMeta(key, value){
  const db = await openDB();
  const transaction = db.transaction('meta', 'readwrite');
  transaction.objectStore('meta').put({ key, value });
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

/* ---------- Environments ---------- */
export async function getAllEnvironments(){
  const db = await openDB();
  const transaction = db.transaction('environments', 'readonly');
  const store = transaction.objectStore('environments');
  const all = await reqToPromise(store.getAll());
  return all.sort((a,b)=> (a.order ?? 0) - (b.order ?? 0));
}

export async function putEnvironment(env){
  const db = await openDB();
  const transaction = db.transaction('environments', 'readwrite');
  transaction.objectStore('environments').put(env);
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

export async function deleteEnvironment(id){
  const db = await openDB();
  const transaction = db.transaction('environments', 'readwrite');
  transaction.objectStore('environments').delete(id);
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

/* ---------- Lists ---------- */
export async function getAllLists(){
  const db = await openDB();
  const transaction = db.transaction('lists', 'readonly');
  const store = transaction.objectStore('lists');
  const all = await reqToPromise(store.getAll());
  return all.sort((a,b)=> (a.order ?? 0) - (b.order ?? 0));
}

export async function putList(list){
  const db = await openDB();
  const transaction = db.transaction('lists', 'readwrite');
  transaction.objectStore('lists').put(list);
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

export async function deleteList(id){
  const db = await openDB();
  const transaction = db.transaction('lists', 'readwrite');
  transaction.objectStore('lists').delete(id);
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

/* ---------- Entries ---------- */
export async function getAllEntries(){
  const db = await openDB();
  const transaction = db.transaction('entries', 'readonly');
  const store = transaction.objectStore('entries');
  return reqToPromise(store.getAll());
}

export async function getEntry(id){
  const db = await openDB();
  const transaction = db.transaction('entries', 'readonly');
  return reqToPromise(transaction.objectStore('entries').get(id));
}

export async function putEntry(entry){
  const db = await openDB();
  const transaction = db.transaction('entries', 'readwrite');
  transaction.objectStore('entries').put(entry);
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

export async function deleteEntry(id){
  const db = await openDB();
  const transaction = db.transaction('entries', 'readwrite');
  transaction.objectStore('entries').delete(id);
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

/* ---------- Bulk replace (backup import) ---------- */
export async function replaceAll({ environments, lists, entries }){
  const db = await openDB();
  const transaction = db.transaction(['environments','lists','entries'], 'readwrite');
  const envStore  = transaction.objectStore('environments');
  const listStore = transaction.objectStore('lists');
  const entryStore= transaction.objectStore('entries');

  envStore.clear();
  listStore.clear();
  entryStore.clear();

  (environments||[]).forEach(e => envStore.put(e));
  (lists||[]).forEach(l => listStore.put(l));
  (entries||[]).forEach(e => entryStore.put(e));

  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

/* ---------- Clear everything ---------- */
export async function clearAll(){
  const db = await openDB();
  const transaction = db.transaction(['environments','lists','entries','meta'], 'readwrite');
  transaction.objectStore('environments').clear();
  transaction.objectStore('lists').clear();
  transaction.objectStore('entries').clear();
  transaction.objectStore('meta').clear();
  return new Promise((resolve, reject)=>{
    transaction.oncomplete = ()=> resolve();
    transaction.onerror = ()=> reject(transaction.error);
  });
}

/* ---------- Utilities ---------- */
export function uid(){
  return crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,10);
}

export function now(){
  return Date.now();
}

/* ---------- Storage estimation ---------- */
export async function estimateStorage(){
  if(navigator.storage && navigator.storage.estimate){
    try{ return await navigator.storage.estimate(); }
    catch(e){ return null; }
  }
  return null;
}

/* ---------- Export DB object (optional) ---------- */
export default {
  openDB,
  getMeta, setMeta,
  getAllEnvironments, putEnvironment, deleteEnvironment,
  getAllLists, putList, deleteList,
  getAllEntries, getEntry, putEntry, deleteEntry,
  replaceAll, clearAll,
  uid, now, estimateStorage
};