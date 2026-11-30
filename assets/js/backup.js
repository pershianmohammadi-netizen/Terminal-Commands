/* ================= backup.js — خروجی و بازیابی Markdown ================= */
const MD_META_PREFIX = '<!-- notebook-meta ';
const MD_META_SUFFIX = ' -->';

function mdCell(s){ return String(s).replace(/\|/g,'\\|').replace(/\r?\n/g,' '); }

function buildMarkdown(){
  const meta = { app:'Terminal Command Notebook', version:2, createdAt:new Date().toISOString(), lists:state.lists, ids:state.entries.map(e=>e.id) };
  const lines = [];
  lines.push(MD_META_PREFIX + JSON.stringify(meta) + MD_META_SUFFIX);
  lines.push('# دفترچه دستورات ترمینال');
  lines.push('');
  let n = 0;
  state.lists.forEach(l=>{
    const items = state.entries.filter(e=>(e.lists||[]).includes(l.id));
    if(!items.length) return;
    n++;
    lines.push(`## ${n}. ${l.name}`);
    lines.push('| دستور | کاربرد |');
    lines.push('| --- | --- |');
    items.forEach(e=> lines.push(`| \`${mdCell(e.code)}\` | ${mdCell(e.title)} |`));
    lines.push('');
  });
  const untagged = state.entries.filter(e=>!(e.lists||[]).length);
  if(untagged.length){
    n++;
    lines.push(`## ${n}. بدون فهرست`);
    lines.push('| دستور | کاربرد |');
    lines.push('| --- | --- |');
    untagged.forEach(e=> lines.push(`| \`${mdCell(e.code)}\` | ${mdCell(e.title)} |`));
    lines.push('');
  }
  if(!state.entries.length) lines.push('_هیچ دستوری ذخیره نشده است._');
  return lines.join('\n');
}

function parseMarkdownBackup(text){
  /* حالت ۱: بکاپ خود برنامه — متادیتا دارد، بازگردانی کامل و بدون افت */
  const metaMatch = text.match(/<!--\s*notebook-meta\s+([\s\S]*?)\s*-->/);
  if(metaMatch){
    try{
      const meta = JSON.parse(metaMatch[1]);
      if(meta && Array.isArray(meta.lists)){
        const lists = meta.lists.filter(l=>l && typeof l.name==='string')
          .map((l,i)=>({ id:String(l.id||('list-'+i)), name:l.name, color: typeof l.color==='string'?l.color:pickColor(i) }));
        const entries = [];
        const tableRows = [...text.matchAll(/^\|\s*`([\s\S]*?)`\s*\|\s*(.*?)\s*\|\s*$/gm)];
        tableRows.forEach((m,i)=>{
          const code = m[1].replace(/\\\|/g,'|');
          const title = m[2].replace(/\\\|/g,'|');
          if(!title && !code) return;
          entries.push({ id: (meta.ids && meta.ids[entries.length]) ? String(meta.ids[entries.length]) : ('md-'+i), title, code, lists:[] });
        });
        const sections = text.split(/^##\s+/m).slice(1);
        let cursor = 0;
        sections.forEach(sec=>{
          const secName = sec.split('\n')[0].replace(/^\d+\.\s*/,'').trim();
          const rows = [...sec.matchAll(/^\|\s*`([\s\S]*?)`\s*\|\s*(.*?)\s*\|\s*$/gm)];
          const list = lists.find(l=>l.name === secName);
          rows.forEach(()=>{
            if(entries[cursor]){
              if(list) entries[cursor].lists = [list.id];
              cursor++;
            }
          });
        });
        return { lists, entries, exact:true };
      }
    }catch(e){ /* fall through */ }
  }
  /* حالت ۲: هر فایل md جدولی — عنوان سکشن «## نام» یا شماره‌دار ساده «۱. نام» */
  const lists = [];
  const entries = [];
  const headingRe = /^(?:#{1,3}\s+(.+)|([۰-۹0-9]+[.)]\s+.+))\s*$/;
  let currentName = '';
  const rowRe = /^\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$/;
  text.split(/\r?\n/).forEach(line=>{
    const h = line.trim().match(headingRe);
    if(h){
      currentName = (h[1]||h[2]).replace(/^[۰-۹0-9]+[.)]?\s*/,'').trim();
      return;
    }
    const m = line.match(rowRe);
    if(!m) return;
    const a = m[1], b = m[2];
    if(/^[-:\s]+$/.test(a) || /^[-:\s]+$/.test(b)) return;
    if(a==='دستور' && b==='کاربرد') return;
    const cmd = a.replace(/^`|`$/g,'').replace(/\\\|/g,'|').trim();
    const desc = b.replace(/\\\|/g,'|').trim();
    if(!cmd) return;
    let listId = null;
    if(currentName && currentName !== 'بدون فهرست'){
      let l = lists.find(x=>x.name===currentName);
      if(!l){ l = { id:uid(), name:currentName, color:pickColor(lists.length) }; lists.push(l); }
      listId = l.id;
    }
    entries.push({ id:uid(), title: desc || cmd, code: cmd, lists: listId ? [listId] : [] });
  });
  if(!entries.length) throw new Error('no rows');
  return { lists, entries, exact:false };
}

function exportBackup(){
  const blob = new Blob([buildMarkdown()], { type:'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'terminal-commands-backup-'+new Date().toISOString().slice(0,10)+'.md';
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 4000);
}

async function importBackupFile(file){
  const text = await file.text();
  let result;
  if(file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')){
    /* سازگاری با بکاپ JSON قدیمی */
    const data = JSON.parse(text);
    if(data && data.version === 2 && Array.isArray(data.lists) && Array.isArray(data.entries)){
      result = {
        lists: data.lists.filter(l=>l&&typeof l.name==='string').map((l,i)=>({ id:String(l.id||('list-'+i)), name:l.name, color:typeof l.color==='string'?l.color:pickColor(i) })),
        entries: data.entries.map(sanitizeEntry).filter(Boolean),
        exact:true
      };
    }else{
      const arr = Array.isArray(data) ? data : (Array.isArray(data && data.entries) ? data.entries : null);
      if(!arr) throw new Error('invalid json');
      result = { lists: state.lists, entries: arr.map((x,i)=>({ id:String(x.id||('import-'+i)), title:x.title, code:x.code, lists:Array.isArray(x.lists)?x.lists:[] })).filter(x=>typeof x.title==='string'&&typeof x.code==='string'), exact:true };
    }
  }else{
    result = parseMarkdownBackup(text);
  }
  const msg = result.exact
    ? `بکاپ شامل ${result.entries.length} دستور و ${result.lists.length} فهرست است. محتوای فعلی جایگزین شود؟`
    : `فایل Markdown شامل ${result.entries.length} دستور در ${result.lists.length} بخش شناسایی شد (جدول دستور/کاربرد). محتوای فعلی جایگزین شود؟`;
  if(!confirm(msg)) return;
  state = { version:2, lists:result.lists, entries:result.entries };
  activeFilter = 'all'; searchQuery = '';
  document.getElementById('searchInput').value = '';
  persist(); render();
  alert('بکاپ با موفقیت وارد شد.');
}