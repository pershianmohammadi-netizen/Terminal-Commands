/* ================= commands.js — رندر دستورها، ویرایشگر، کپی ================= */
function render(){
  renderFilters();
  renderListsPanel();
  const root = document.getElementById('entries');
  root.replaceChildren();
  const q = searchQuery.trim();

  const filtered = state.entries.filter(e=>{
    if(activeFilter === 'none'){ if((e.lists||[]).length) return false; }
    else if(activeFilter !== 'all'){ if(!(e.lists||[]).includes(activeFilter)) return false; }
    if(q && !matchesQuery(e, q)) return false;
    return true;
  });

  if(!state.entries.length){
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'هنوز دستوری ذخیره نکرده‌ای. با دکمه + یک دستور جدید اضافه کن.';
    root.append(empty); return;
  }
  if(!filtered.length){
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'نتیجه‌ای برای این جستجو/فیلتر پیدا نشد.';
    root.append(empty); return;
  }

  filtered.forEach(item=>{
    const section = document.createElement('section');
    section.className = 'section';

    const heading = document.createElement('div');
    heading.className = 'title-box';
    const title = document.createElement('span');
    highlightInto(title, item.title, q);
    entryListObjects(item).forEach(o=>{
      const pill = document.createElement('span');
      pill.className = 'tag-pill';
      pill.textContent = o.name;
      pill.style.background = o.color;
      pill.style.color = readableTextOn(o.color);
      title.append(pill);
    });

    const controls = document.createElement('div');
    controls.className = 'title-actions';
    const edit = document.createElement('button');
    edit.className = 'small'; edit.textContent = 'ویرایش';
    edit.addEventListener('click', ()=>openEditor(item.id));
    const del = document.createElement('button');
    del.className = 'small'; del.textContent = 'حذف';
    del.addEventListener('click', ()=>deleteEntry(item.id));
    controls.append(edit, del);
    heading.append(title, controls);
    applyTitleStyle(heading, item);

    const box = document.createElement('div');
    box.className = 'code-box';
    const copy = document.createElement('button');
    copy.className = 'copy'; copy.type = 'button'; copy.textContent = 'کپی کد';
    copy.addEventListener('click', ()=>copyCode(item.code, copy));
    const pre = document.createElement('pre');
    const code = document.createElement('code');
    highlightInto(code, item.code, q);
    pre.append(code);
    box.append(copy, pre);
    section.append(heading, box);
    root.append(section);
  });
}

async function copyCode(value, button){
  try{
    if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
    else{
      const area=document.createElement('textarea');
      area.value=value; area.style.position='fixed'; area.style.opacity='0';
      document.body.append(area); area.select();
      const ok=document.execCommand('copy'); area.remove();
      if(!ok) throw new Error('copy failed');
    }
    const old=button.textContent;
    button.textContent='کپی شد ✓'; button.classList.add('copied');
    setTimeout(()=>{ button.textContent=old; button.classList.remove('copied'); },1500);
  }catch(e){ alert('کپی خودکار در این مرورگر پشتیبانی نشد. کد را انتخاب و دستی کپی کن.'); }
}

let editingId = null;

function renderEditorLists(selected){
  const wrap = document.getElementById('entryLists');
  wrap.replaceChildren();
  if(!state.lists.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'هنوز فهرستی نساخته‌ای. از پنل «فهرست‌ها و تگ‌ها» پایین صفحه اضافه کن.';
    wrap.append(p); return;
  }
  state.lists.forEach(l=>{
    const lab = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.value = l.id;
    cb.checked = selected.includes(l.id);
    lab.append(cb, document.createTextNode(l.name));
    wrap.append(lab);
  });
}
function openEditor(id=null){
  editingId = id;
  const item = id ? state.entries.find(x=>x.id===id) : null;
  document.getElementById('dialogTitle').textContent = item ? 'ویرایش دستور' : 'افزودن دستور جدید';
  document.getElementById('entryTitle').value = item ? item.title : '';
  document.getElementById('entryCode').value = item ? item.code : '';
  renderEditorLists(item ? (item.lists||[]) : []);
  document.getElementById('editorOverlay').classList.add('show');
  setTimeout(()=>document.getElementById('entryTitle').focus(),50);
}
function closeEditor(){
  document.getElementById('editorOverlay').classList.remove('show');
  document.getElementById('entryForm').reset();
  editingId = null;
}
function saveEntryFromForm(){
  const title = document.getElementById('entryTitle').value.trim();
  const code = document.getElementById('entryCode').value;
  if(!title || !code.trim()) return;
  const lists = Array.from(document.querySelectorAll('#entryLists input:checked')).map(cb=>cb.value);
  if(editingId){
    const item = state.entries.find(x=>x.id===editingId);
    if(item){ item.title = title; item.code = code; item.lists = lists; }
  }else{
    state.entries.unshift({ id: uid(), title, code, lists });
  }
  persist(); render(); closeEditor();
}
function deleteEntry(id){
  if(!confirm('این دستور حذف شود؟')) return;
  state.entries = state.entries.filter(x=>x.id!==id);
  persist(); render();
}