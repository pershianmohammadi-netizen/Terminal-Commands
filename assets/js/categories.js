/* ================= categories.js — فهرست‌ها، تگ‌ها و رنگ عنوان ================= */
function listById(id){ return state.lists.find(l=>l.id===id) || null; }
function entryListObjects(entry){ return (entry.lists||[]).map(listById).filter(Boolean); }

function titleBackgroundFor(entry){
  const objs = entryListObjects(entry);
  if(!objs.length) return null;
  if(objs.length === 1) return objs[0].color;
  return `linear-gradient(110deg, ${objs.slice(0,3).map(o=>o.color).join(', ')})`;
}
function applyTitleStyle(heading, entry){
  const bg = titleBackgroundFor(entry);
  if(!bg) return;
  heading.style.background = bg;
  const objs = entryListObjects(entry);
  const lum = objs.reduce((s,o)=>s+relativeLuminance(o.color),0)/objs.length;
  heading.style.color = lum > 0.55 ? '#0a1a14' : '#ffffff';
  heading.style.borderRightColor = objs[0].color;
  heading.querySelectorAll('.small').forEach(b=>{
    b.style.background = lum > 0.55 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.18)';
    b.style.color = lum > 0.55 ? '#0a1a14' : '#ffffff';
    b.style.borderColor = lum > 0.55 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.35)';
  });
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

/* پنل مدیریت فهرست‌ها — پایین صفحه، زیر توضیحات */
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
    const dot = document.createElement('span');
    dot.style.cssText = `width:12px;height:12px;border-radius:50%;background:${l.color};display:inline-block;flex-shrink:0`;
    const name = document.createElement('span');
    name.className = 'name';
    name.append(dot, document.createTextNode(l.name));

    const rename = document.createElement('button');
    rename.className = 'small'; rename.textContent = 'تغییر نام';
    rename.addEventListener('click', ()=>{
      const input = document.createElement('input');
      input.type='text'; input.value = l.name;
      row.replaceChild(input, name);
      input.focus();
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
    del.className = 'small'; del.textContent = 'حذف';
    del.addEventListener('click', ()=>{
      if(!confirm(`فهرست «${l.name}» حذف شود؟ دستورها حذف نمی‌شوند ولی از این فهرست خارج می‌شوند.`)) return;
      state.lists = state.lists.filter(x=>x.id!==l.id);
      state.entries.forEach(e=>{ e.lists = (e.lists||[]).filter(id=>id!==l.id); });
      if(activeFilter === l.id) activeFilter = 'all';
      persist(); render();
    });

    row.append(name, rename, del);
    wrap.append(row);
  });
}

function addListFromInput(){
  const input = document.getElementById('newListName');
  const name = input.value.trim();
  if(!name) return;
  if(state.lists.some(l=>l.name === name)){ alert('این نام قبلاً استفاده شده.'); return; }
  state.lists.push({ id: uid(), name, color: pickColor(state.lists.length) });
  input.value = '';
  persist(); render();
}