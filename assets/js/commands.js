/* ================= commands.js — رندر دستورها، ویرایشگر، کپی ================= */
const faNum = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

function visibleEntries(){
  const pq = parseQuery(searchQuery);
  let arr = state.entries.filter(e=>{
    if(activeFilter === 'none') return !(e.lists||[]).length;
    if(activeFilter !== 'all') return (e.lists||[]).includes(activeFilter);
    return true;
  });
  if(pq.raw){
    arr = arr.map((e,i)=>({ e, i, s:scoreEntry(e, pq) }))
             .filter(x=>x.s > 0)
             .sort((a,b)=> b.s - a.s || a.i - b.i)
             .map(x=>x.e);
  }
  return arr;
}

function render(){
  renderFilters();
  renderListsPanel();
  const root = document.getElementById('entries');
  root.replaceChildren();
  const q = searchQuery.trim();
  const info = document.getElementById('countInfo');
  document.getElementById('clearSearch').classList.toggle('show', !!searchQuery);

  if(!state.entries.length){
    info.textContent = '';
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'هنوز دستوری ذخیره نکرده‌ای. با دکمه + یک دستور جدید اضافه کن.';
    root.append(empty); return;
  }
  const filtered = visibleEntries();
  info.textContent = (q || activeFilter !== 'all')
    ? `${faNum(filtered.length)} نتیجه از ${faNum(state.entries.length)} دستور`
    : `${faNum(state.entries.length)} دستور`;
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
    const main = document.createElement('div');
    main.className = 'title-main';
    const title = document.createElement('span');
    title.className = 'title-text';
    highlightInto(title, item.title, q);
main.append(title);

if(item.description){
  const description = document.createElement('div');
  description.className = 'entry-description';
  highlightInto(description, item.description, q);
  main.append(description);
}
    const objs = entryListObjects(item);
    if(objs.length){
      const tags = document.createElement('span');
      tags.className = 'title-tags';
      objs.forEach(o=>{
        const pill = document.createElement('span');
        pill.className = 'tag-pill';
        pill.textContent = o.name;
        tags.append(pill);
      });
      main.append(tags);
    }

    const controls = document.createElement('div');
controls.className = 'title-actions';

const edit = document.createElement('button');
edit.className = 'icon-action edit-action';
edit.type = 'button';
edit.title = 'ویرایش دستور';
edit.setAttribute('aria-label', 'ویرایش دستور');
edit.innerHTML = `
  <svg viewBox="0 0 24 24" fill="none"
       stroke="currentColor" stroke-width="1.8"
       stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20h9"/>
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/>
  </svg>
`;
edit.addEventListener('click', () => openEditor(item.id));

const del = document.createElement('button');
del.className = 'icon-action delete-action';
del.type = 'button';
del.title = 'حذف دستور';
del.setAttribute('aria-label', 'حذف دستور');
del.innerHTML = `
  <svg viewBox="0 0 24 24" fill="none"
       stroke="currentColor" stroke-width="2"
       stroke-linecap="round">
    <path d="m18 6-12 12M6 6l12 12"/>
  </svg>
`;
del.addEventListener('click', () => deleteEntry(item.id));

controls.append(edit, del);
    heading.append(main, controls);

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
  }catch(e){ toast('کپی خودکار پشتیبانی نشد؛ کد را انتخاب و دستی کپی کن.'); }
}

let editingId = null;

function selectedListIds(){
  return Array.from(document.querySelectorAll('#entryLists input:checked')).map(cb=>cb.value);
}
function renderEditorLists(selected){
  const wrap = document.getElementById('entryLists');
  wrap.replaceChildren();
  if(!state.lists.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'هنوز فهرستی نساخته‌ای. پایین، نام فهرست را بنویس و «افزودن» بزن.';
    wrap.append(p); return;
  }
  state.lists.forEach(l=>{
    const lab = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.value = l.id;
    cb.checked = selected.includes(l.id);
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.cssText = `width:10px;height:10px;border-radius:50%;background:${l.color};display:inline-block`;
    lab.append(cb, dot, document.createTextNode(l.name));
    wrap.append(lab);
  });
}
function quickAddList(){
  const input = document.getElementById('quickList');
  const selected = selectedListIds();
  const id = createList(input.value);
  if(!id) return;
  input.value = '';
  selected.push(id);
  renderEditorLists(selected);
  render();
}
function openEditor(id=null){
  editingId = id;
  const item = id ? state.entries.find(x=>x.id===id) : null;
  document.getElementById('dialogTitle').textContent = item ? 'ویرایش دستور' : 'افزودن دستور جدید';
  document.getElementById('entryTitle').value = item ? item.title : '';
  document.getElementById('entryDescription').value =
  item ? (item.description || '') : '';
  document.getElementById('entryCode').value = item ? item.code : '';
  document.getElementById('quickList').value = '';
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
  const description = document.getElementById('entryDescription').value.trim();
  const code = document.getElementById('entryCode').value;
  if(!title || !code.trim()) return;
  const lists = selectedListIds();
  if(editingId){
    const item = state.entries.find(x=>x.id===editingId);
    if(item){
  item.title = title;
  item.description = description;
  item.code = code;
  item.lists = lists;
}
  }else{
    state.entries.unshift({
  id: uid(),
  title,
  description,
  code,
  lists
});
  }
  persist(); render(); closeEditor();
}
function deleteEntry(id){
  if(!confirm('این دستور حذف شود؟')) return;
  state.entries = state.entries.filter(x=>x.id!==id);
  persist(); render();
}
