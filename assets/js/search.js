/* ================= search.js — جستجوی substring + هایلایت ================= */
function matchesQuery(entry, query){
  const qTokens = String(query).toLowerCase().split(/\s+/).filter(Boolean);
  if(!qTokens.length) return true;
  const target = (entry.title + ' ' + entry.code).toLowerCase();
  return qTokens.every(q => target.includes(q));   /* هر کلمه، هر جای متن */
}
function highlightInto(el, text, query){
  const tokens = [...new Set(String(query).toLowerCase().split(/\s+/).filter(Boolean))];
  if(!tokens.length){ el.textContent = text; return; }
  const lower = text.toLowerCase();
  const ranges = [];
  for(const t of tokens){
    let i = 0;
    while((i = lower.indexOf(t, i)) !== -1){ ranges.push([i, i+t.length]); i += t.length; }
  }
  if(!ranges.length){ el.textContent = text; return; }
  ranges.sort((a,b)=>a[0]-b[0]);
  const merged = [];
  for(const r of ranges){
    const last = merged[merged.length-1];
    if(last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  let pos = 0;
  for(const [s,e] of merged){
    if(s > pos) el.append(document.createTextNode(text.slice(pos, s)));
    const m = document.createElement('mark');
    m.textContent = text.slice(s, e);
    el.append(m);
    pos = e;
  }
  if(pos < text.length) el.append(document.createTextNode(text.slice(pos)));
}