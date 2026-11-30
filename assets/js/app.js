/* ================= app.js — راه‌اندازی و اتصال رویدادها ================= */
state = loadState();
initTheme();
render();

document.getElementById('addBtn').addEventListener('click', ()=>openEditor());
document.getElementById('cancelBtn').addEventListener('click', closeEditor);
document.getElementById('editorOverlay').addEventListener('click', e=>{ if(e.target.id==='editorOverlay') closeEditor(); });
document.getElementById('entryForm').addEventListener('submit', e=>{ e.preventDefault(); saveEntryFromForm(); });

document.getElementById('searchInput').addEventListener('input', e=>{ searchQuery = e.target.value; render(); });

document.getElementById('themeBtn').addEventListener('click', ()=>{
  const cur = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(cur === 'light' ? 'dark' : 'light');
});

document.getElementById('addListBtn').addEventListener('click', addListFromInput);
document.getElementById('newListName').addEventListener('keydown', e=>{
  if(e.key==='Enter'){ e.preventDefault(); addListFromInput(); }
});

document.getElementById('exportBtn').addEventListener('click', exportBackup);
document.getElementById('importBtn').addEventListener('click', ()=>document.getElementById('backupFile').click());
document.getElementById('backupFile').addEventListener('change', async e=>{
  const file = e.target.files[0]; if(!file) return;
  try{ await importBackupFile(file); }
  catch(err){ alert('فایل بکاپ معتبر نیست. فایل .md خروجی همین برنامه یا یک Markdown جدولی (دستور/کاربرد) بده.'); }
  finally{ e.target.value = ''; }
});