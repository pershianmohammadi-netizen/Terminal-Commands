/* ================= app.js — راه‌اندازی و اتصال رویدادها ================= */
state = loadState();
initTheme();
render();

const $ = id => document.getElementById(id);

$('addBtn').addEventListener('click', ()=>openEditor());
$('cancelBtn').addEventListener('click', closeEditor);
$('editorOverlay').addEventListener('click', e=>{ if(e.target.id==='editorOverlay') closeEditor(); });
$('entryForm').addEventListener('submit', e=>{ e.preventDefault(); saveEntryFromForm(); });
$('quickListBtn').addEventListener('click', quickAddList);
$('quickList').addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); quickAddList(); } });

$('searchInput').addEventListener('input', e=>{ searchQuery = e.target.value; render(); });
$('clearSearch').addEventListener('click', ()=>{ searchQuery = ''; $('searchInput').value = ''; render(); $('searchInput').focus(); });

$('themeBtn').addEventListener('click', ()=>{
  const cur = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(cur === 'light' ? 'dark' : 'light');
});

$('addListBtn').addEventListener('click', addListFromInput);
$('newListName').addEventListener('keydown', e=>{
  if(e.key==='Enter'){ e.preventDefault(); addListFromInput(); }
});

$('exportBtn').addEventListener('click', exportBackup);
$('importBtn').addEventListener('click', ()=>$('backupFile').click());
$('backupFile').addEventListener('change', async e=>{
  const file = e.target.files[0]; if(!file) return;
  try{ await importBackupFile(file); }
  catch(err){ toast('فایل بکاپ معتبر نیست؛ فایل .md خروجی همین برنامه (یا Markdown جدولی دستور/کاربرد) را انتخاب کن.'); }
  finally{ e.target.value = ''; }
});

/* میان‌بر دسکتاپ: «/» یا Ctrl+K برای جستجو، Esc برای بستن پنجره */
document.addEventListener('keydown', e=>{
  const typing = /^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName || '');
  if(e.key === 'Escape'){ closeEditor(); $('choiceOverlay').classList.remove('show'); return; }
  if((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')){
    e.preventDefault(); $('searchInput').focus(); $('searchInput').select();
  }
});