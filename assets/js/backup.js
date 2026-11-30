/* ================= backup.js — خروجی و بازیابی Markdown =================
   فرمت فایل:
     <!-- notebook-meta {...} -->        ← متادیتای نامرئی (تگ‌ها، رنگ‌ها، شناسه‌ها)
     # دفترچه دستورات ترمینال
     ## ۱. نام فهرست
     | دستور | کاربرد |
     | --- | --- |
     | `دستور` | توضیح |
   هر دستور فقط یک‌بار در فایل می‌آید (زیر فهرست اولش)؛ بقیه‌ی تگ‌ها در متادیتا ذخیره می‌شوند. */
const MD_META_PREFIX = '<!-- notebook-meta ';
const MD_META_SUFFIX = ' -->';
const NO_LIST_NAME = 'بدون فهرست';

function safeJson(o){ return JSON.stringify(o).replace(/</g,'\\u003c').replace(/>/g,'\\u003e'); }

/* ---------- کدگذاری سلول‌های جدول ---------- */
function encodeCode(code){
  const t = String(code).replace(/\r\n?/g,'\n');
  let maxRun = 0;
  (t.match(/`+/g) || []).forEach(r => { maxRun = Math.max(maxRun, r.length); });
  const fence = '`'.repeat(maxRun + 1);
  const pad = (t.startsWith('`') || t.endsWith('`') || (t.startsWith(' ') && t.endsWith(' '))) ? ' ' : '';
  return fence + pad + t.replace(/\|/g,'\\|').replace(/\n/g,'<br>') + pad + fence;
}
function encodeTitle(title){
  return String(title).replace(/\r?\n/g,' ').replace(/\|/g,'\\|');
}
function decodeCode(cell){
  const m = cell.match(/^(`+)([\s\S]*?)\1$/);
  let body = m ? m[2] : cell;
  if(m && body.length > 2 && body.startsWith(' ') && body.endsWith(' ') && body.trim() !== '') body = body.slice(1, -1);
  return body.replace(/<br\s*\/?>/gi,'\n');
}

function primaryListId(e){
  return (e.lists || []).find(id => listById(id)) || null;
}

function buildMarkdown(){
  const groups = [];
  state.lists.forEach(l=>{
    const items = state.entries.filter(e=>primaryListId(e) === l.id);
    if(items.length) groups.push({ name:l.name, items });
  });
  const untagged = state.entries.filter(e=>!primaryListId(e));
  if(untagged.length) groups.push({ name:NO_LIST_NAME, items:untagged });
  const ordered = groups.flatMap(g=>g.items);

  const meta = {
    app:'Terminal Command Notebook', version:3, createdAt:new Date().toISOString(),
    lists: state.lists,
    entries: ordered.map(e=>({
  id: e.id,
  description: e.description || '',
  lists: (e.lists || []).filter(id=>listById(id))
}))
  };
  const lines = [];
  lines.push(MD_META_PREFIX + safeJson(meta) + MD_META_SUFFIX);
  lines.push('# دفترچه دستورات ترمینال');
  lines.push('');
  groups.forEach((g,i)=>{
    lines.push(`## ${i+1}. ${g.name}`);
    lines.push('| دستور | عنوان / کاربرد | توضیحات |');
    lines.push('| --- | --- | --- |');
    g.items.forEach(e=> lines.push(
  `| ${encodeCode(e.code)} | ${encodeTitle(e.title)} | ${encodeTitle(e.description || '')} |`
));
    lines.push('');
  });
  if(!ordered.length) lines.push('_هیچ دستوری ذخیره نشده است._');
  return lines.join('\n');
}

/* ---------- خواندن Markdown ---------- */
function splitRow(line){
  const t = line.trim();
  if(!t.startsWith('|')) return null;
  const cells = [];
  let cur = '';
  for(let i = 1; i < t.length; i++){
    const ch = t[i];
    if(ch === '\\' && t[i+1] === '|'){ cur += '|'; i++; continue; }
    if(ch === '|'){ cells.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if(cur.trim() !== '') cells.push(cur.trim());
  return cells;
}
const isSepCell = c => /^:?-{2,}:?$/.test(c.trim());
function isSepRow(cells){ return !!cells && cells.length >= 2 && cells.every(isSepCell); }

function extractMeta(text){
  const m = text.match(/<!--\s*notebook-meta\s+([\s\S]*?)\s*-->/);
  if(!m) return null;
  try{ const meta = JSON.parse(m[1]); return (meta && Array.isArray(meta.lists)) ? meta : null; }
  catch(e){ return null; }
}

function parseMarkdownBackup(text){
  const meta = extractMeta(text);
  const rows = [];   /* { code, title, section } */
  const lines = text.split(/\r?\n/);
  let section = '';
  for(let i = 0; i < lines.length; i++){
    const line = lines[i].trim();
    const h = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if(h){ section = h[1].length === 1 ? '' : stripNumbering(h[2]); continue; }
    const plain = line.match(/^[۰-۹0-9]+[.)]\s+(.+)$/);
    if(plain){ section = stripNumbering(plain[1]); continue; }
    const cells = splitRow(line);
    if(!cells || cells.length < 2 || isSepRow(cells)) continue;
    if(isSepRow(splitRow(lines[i+1] || ''))) continue;    /* ردیف سرستون جدول */
    const code = decodeCode(cells[0]).replace(/\s+$/,'');
    const title = cells[1].replace(/<br\s*\/?>/gi,' ').trim();
    if(!code.trim()) continue;
    rows.push({
  code,
  title: title || code,
  description: cells[2] || '',
  section
});
  }
  if(!rows.length) throw new Error('no rows');

  /* فهرست‌ها: اول از متادیتا، بعد بخش‌های جدید فایل */
  const lists = meta ? meta.lists.map(sanitizeList).filter(Boolean) : [];
  rows.forEach(r=>{
    if(!r.section || r.section === NO_LIST_NAME) return;
    if(!lists.some(l=>l.name === r.section)) lists.push({ id:uid(), name:r.section, color:pickColor(lists.length) });
  });

  const exact = !!(meta && Array.isArray(meta.entries) && meta.entries.length === rows.length);
  const entries = rows.map((r,i)=>{
    let ids = [];
    let id = uid();
    if(exact){
      const me = meta.entries[i] || {};
      if(me.id) id = String(me.id);
      ids = (Array.isArray(me.lists) ? me.lists : []).filter(x => lists.some(l=>l.id === x));
    }
    if(!ids.length && r.section && r.section !== NO_LIST_NAME){
      const l = lists.find(x=>x.name === r.section);
      if(l) ids = [l.id];
    }
    return {
  id,
  title: r.title,
  description: exact
    ? (meta.entries[i].description || r.description || '')
    : (r.description || ''),
  code: r.code,
  lists: ids
};
  });
  return { lists, entries, exact };
}

function parseLegacyJson(text){
  const data = JSON.parse(text);
  if(data && data.version === 2 && Array.isArray(data.lists) && Array.isArray(data.entries)){
    return { lists:data.lists.map(sanitizeList).filter(Boolean), entries:data.entries.map(sanitizeEntry).filter(Boolean), exact:true };
  }
  const arr = Array.isArray(data) ? data : (Array.isArray(data && data.entries) ? data.entries : null);
  if(!arr) throw new Error('invalid json');
  const entries = arr.map(sanitizeEntry).filter(Boolean);
  if(!entries.length) throw new Error('no rows');
  return { lists:[], entries, exact:false };
}

/* ---------- خروجی: فایل .md در پوشه‌ی دانلودها ---------- */
async function exportBackup(){
  const md = buildMarkdown();
  const name = 'terminal-commands-backup-' + new Date().toISOString().slice(0,10) + '.md';
  const blob = new Blob([md], { type:'text/markdown;charset=utf-8' });
  try{
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 8000);
    toast('فایل بکاپ ساخته شد: ' + name + ' (پوشه Downloads)');
  }catch(e){
    /* مرورگرهایی که دانلود blob را قبول نمی‌کنند: اشتراک‌گذاری یا باز کردن data-URL */
    try{
      const file = new File([blob], name, { type:'text/markdown' });
      if(navigator.canShare && navigator.canShare({ files:[file] })){ await navigator.share({ files:[file] }); return; }
    }catch(_){}
    window.open('data:text/markdown;charset=utf-8,' + encodeURIComponent(md), '_blank');
  }
}

/* ---------- پنجره‌ی انتخاب ---------- */
function askChoice(text, buttons){
  return new Promise(resolve=>{
    const overlay = document.getElementById('choiceOverlay');
    const box = document.getElementById('choiceBtns');
    document.getElementById('choiceText').textContent = text;
    box.replaceChildren();
    const finish = v => { overlay.classList.remove('show'); resolve(v); };
    buttons.forEach(b=>{
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'action' + (b.primary ? ' primary' : '');
      btn.textContent = b.label;
      btn.addEventListener('click', ()=>finish(b.value));
      box.append(btn);
    });
    overlay.onclick = e => { if(e.target === overlay) finish('cancel'); };
    overlay.classList.add('show');
  });
}

/* ---------- ورودی ---------- */
function mergeInto(result){
  const idMap = {};
  result.lists.forEach(l=>{
    const same = state.lists.find(x=>x.name === l.name);
    if(same){ idMap[l.id] = same.id; }
    else{
      const nl = { id: state.lists.some(x=>x.id === l.id) ? uid() : l.id, name:l.name, color:l.color };
      state.lists.push(nl); idMap[l.id] = nl.id;
    }
  });
  let added = 0;
  result.entries.forEach(e=>{
    if(state.entries.some(x=>x.title === e.title && x.code === e.code)) return;
    const lists = (e.lists||[]).map(id=>idMap[id]).filter(Boolean);
    state.entries.push({
  id: state.entries.some(x=>x.id === e.id) ? uid() : e.id,
  title: e.title,
  description: e.description || '',
  code: e.code,
  lists
});
    added++;
  });
  return added;
}

async function importBackupFile(file){
  const text = (await file.text()).replace(/^\uFEFF/,'');
  const trimmed = text.trim();
  const isJson = file.name.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[');
  const result = isJson ? parseLegacyJson(text) : parseMarkdownBackup(text);

  const choice = await askChoice(
    `${result.entries.length} دستور و ${result.lists.length} فهرست در فایل پیدا شد. چه کنم؟`,
    [
      { label:'ادغام با موجودی', value:'merge', primary:true },
      { label:'جایگزین کردن همه', value:'replace' },
      { label:'انصراف', value:'cancel' }
    ]);
  if(choice === 'cancel') return;

  if(choice === 'replace'){
    state = { version:2, lists:result.lists, entries:result.entries };
    toast(`بکاپ وارد شد: ${result.entries.length} دستور`);
  }else{
    const added = mergeInto(result);
    toast(`${added} دستور جدید اضافه شد`);
  }
  activeFilter = 'all'; searchQuery = '';
  document.getElementById('searchInput').value = '';
  persist(); render();
}
