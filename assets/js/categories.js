/* ================= categories.js — فهرست‌ها، تگ‌ها و رنگ نوار عنوان ================= */
function listById(id){ return state.lists.find(l=>l.id===id) || null; }
function entryListObjects(entry){ return (entry.lists||[]).map(listById).filter(Boolean); }

/* نوار عنوان به رنگ تگ‌های انتخاب‌شده: یک تگ = رنگ ساده، چند تگ = گرادیان */
function titleBackgroundFor(entry){
  const objs = entryListObjects(entry);
  if(!objs.length) return null;
  if(objs.length === 1) return objs[0].color;
  return `linear-gradient(110deg, ${objs.slice(0,4).map(o=>o.color).join(', ')})`;
}
function applyTitleStyle(heading, entry){
  const bg = titleBackgroundFor(entry);
  if(!bg) return;
  const objs = entryListObjects(entry);
  const lum = objs.reduce((s,o)=>s+relativeLuminance(o.color),0)/objs.length;
  heading.style.background = bg;
  heading.style.setProperty('--bar-fg', readableOnLuminance(lum));
}

function renderFilters(){
  const row = document.getElementById('filterRow');
  row.replaceChildren();
  const mk = (label, value, color) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (activeFilter === value ? ' active' : '');
    if(color){
      const dot = document.createElement('span');
      dot.className = 'dot'; dot.style.background = color;
      btn.append(dot);
    }
    btn.append(document.createTextNode(label));
    btn.addEventListener('click', ()=>{ activeFilter = value; render(); });
    return btn;
  };
  row.append(mk('همه', 'all', null));
  state.lists.forEach(l=> row.append(mk(l.name, l.id, l.color)));
  row.append(mk('بدون فهرست', 'none', null));
}

/* پنل مدیریت فهرست‌ها — پایین صفحه */
function renderListsPanel(){
  const wrap = document.getElementById('listsList');
  wrap.replaceChildren();
  if(!state.lists.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'هنوز فهرستی نساخته‌ای.';
    wrap.append(p); return;
  }
  state.lists.forEach(l=>{
    const row = document.createElement('div');
    row.className = 'list-row';

    const color = document.createElement('input');
    color.type = 'color'; color.value = l.color; color.className = 'color-input';
    color.title = 'تغییر رنگ فهرست'; color.setAttribute('aria-label', 'رنگ فهرست ' + l.name);
    color.addEventListener('change', ()=>{ l.color = color.value; persist(); render(); });

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = l.name;

    const rename = document.createElement('button');
    rename.className = 'small'; rename.type = 'button'; rename.textContent = 'تغییر نام';
    rename.addEventListener('click', ()=>{
      const input = document.createElement('input');
      input.type='text'; input.value = l.name; input.maxLength = 60;
      row.replaceChild(input, name);
      input.focus(); input.select();
      let finished = false;   /* جلوگیری از اجرای دوباره از طریق blur */
      const done = ()=>{
        if(finished) return;
        finished = true;
        const v = input.value.trim();
        if(v && v !== l.name){ l.name = v; persist(); }
        render();
      };
      input.addEventListener('keydown', e=>{
        if(e.key==='Enter'){ e.preventDefault(); done(); }
        if(e.key==='Escape'){ finished = true; render(); }
      });
      input.addEventListener('blur', done);
    });

    const del = document.createElement('button');
    del.className = 'small'; del.type = 'button'; del.textContent = 'حذف';
    del.addEventListener('click', ()=>{
      if(!confirm(`فهرست «${l.name}» حذف شود؟ دستورها حذف نمی‌شوند، فقط از این فهرست خارج می‌شوند.`)) return;
      state.lists = state.lists.filter(x=>x.id!==l.id);
      state.entries.forEach(e=>{ e.lists = (e.lists||[]).filter(id=>id!==l.id); });
      if(activeFilter === l.id) activeFilter = 'all';
      persist(); render();
    });

    row.append(color, name, rename, del);
    wrap.append(row);
  });
}

/* ساخت فهرست جدید؛ شناسه‌ی فهرست ساخته‌شده را برمی‌گرداند (یا null) */
function createList(name){
  name = String(name||'').trim();
  if(!name) return null;
  if(state.lists.some(l=>l.name === name)){ toast('این نام قبلاً استفاده شده.'); return null; }
  const list = { id: uid(), name, color: pickColor(state.lists.length) };
  state.lists.push(list);
  persist();
  return list.id;
}
function addListFromInput(){
  const input = document.getElementById('newListName');
  if(createList(input.value)){ input.value = ''; render(); }
}
