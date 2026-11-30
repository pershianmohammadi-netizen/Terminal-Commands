/* =========================================================
   environments.js — مدیریت تب‌های محیط ترمینال
   رندر تب‌ها، افزودن محیط جدید، و سوییچ بین محیط‌ها
   ========================================================= */

import * as state from './state.js';

/* ---------- DOM refs (در init پر می‌شوند) ---------- */
let tabsEl = null;

/* =========================================================
   رندر تب‌ها
   ========================================================= */
export function renderEnvironmentTabs(){
  if(!tabsEl) return;
  tabsEl.replaceChildren();

  // تب «همه»
  tabsEl.append(makeTab({
    id: 'all',
    name: 'همه',
    icon: '',
    active: state.state.ui.activeEnvironment === 'all',
  }));

  // تب هر محیط
  for(const env of state.state.environments){
    tabsEl.append(makeTab({
      id: env.id,
      name: env.name,
      icon: env.icon,
      active: state.state.ui.activeEnvironment === env.id,
    }));
  }

  // دکمهٔ افزودن محیط جدید
  tabsEl.append(makeAddTab());
}

/* ---------- یک تب ---------- */
function makeTab({ id, name, icon, active }){
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'env-tab' + (active ? ' active' : '');
  btn.setAttribute('role', 'tab');
  btn.setAttribute('aria-selected', active ? 'true' : 'false');
  btn.dataset.envId = id;

  if(icon){
    const img = document.createElement('img');
    img.src = icon;
    img.alt = '';
    img.className = 'env-icon';
    img.loading = 'lazy';
    img.onerror = ()=>{ img.remove(); }; // اگر آیکون نبود، بی‌صدا حذف شود
    btn.append(img);
  }

  const label = document.createElement('span');
  label.textContent = name;
  btn.append(label);

  btn.addEventListener('click', ()=>{
    if(state.state.ui.activeEnvironment === id) return;
    state.setActiveEnvironment(id);
  });

  return btn;
}

/* ---------- دکمهٔ افزودن محیط ---------- */
function makeAddTab(){
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'env-tab add-tab';
  btn.title = 'افزودن محیط جدید';
  btn.setAttribute('aria-label', 'افزودن محیط جدید');

  const plus = document.createElement('img');
  plus.src = 'assets/icons/plus.svg';
  plus.alt = '';
  plus.width = 14; plus.height = 14;
  plus.onerror = ()=> { plus.remove(); btn.textContent = '＋'; };

  const label = document.createElement('span');
  label.textContent = 'محیط جدید';

  btn.append(plus, label);
  btn.addEventListener('click', ()=> openAddEnvironmentDialog());
  return btn;
}

/* =========================================================
   دیالوگ افزودن محیط (سبک، با prompt ساده)
   ========================================================= */
async function openAddEnvironmentDialog(){
  const name = window.prompt('نام محیط جدید (مثلاً: Zsh، Fish، WSL):');
  if(name === null) return;
  const trimmed = name.trim();
  if(!trimmed) return;

  // آیکون اختیاری
  const icon = window.prompt('آدرس آیکون (اختیاری — مثلاً assets/icons/env-zsh.svg):', '') || '';

  try{
    const env = await state.addEnvironment({ name: trimmed, icon: icon.trim() });
    state.setActiveEnvironment(env.id);
  }catch(err){
    alert(err.message || 'افزودن محیط انجام نشد.');
  }
}

/* =========================================================
   Init
   ========================================================= */
export function initEnvironments(){
  tabsEl = document.getElementById('envTabs');
  if(!tabsEl) return;

  // اولین رندر
  renderEnvironmentTabs();

  // با هر تغییر در state، تب‌ها دوباره رندر شوند
  state.subscribe((_, reason)=>{
    if(reason === 'environments' || reason === 'ui' || reason === 'load'){
      renderEnvironmentTabs();
    }
  });
}