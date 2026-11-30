/* ================= search.js — جستجوی دقیق «ابتدای کلمه» + رتبه‌بندی + هایلایت =================
   قواعد:
   - متن (عنوان و کد) به کلمه‌ها شکسته می‌شود (جداکننده: فاصله و هر علامت مثل - / . _ :).
   - هر کلمه‌ی جستجو باید ابتدای یک کلمه از متن باشد («up» با «upgrade» جور است، با «setup» نه).
   - نتایج رتبه‌بندی می‌شوند: شروع از کلمه‌ی اول، کلمه‌های پشت‌سرهم و به همان ترتیب، و تطابق در عنوان امتیاز بیشتر دارند.
   - ی/ي، ک/ك، ارقام فارسی/عربی، نیم‌فاصله و بزرگ/کوچک نادیده گرفته می‌شوند.
   - اگر جستجو فقط علامت باشد (مثل «--»)، جستجوی زیررشته‌ای انجام می‌شود. */
const CHAR_MAP = { 'ي':'ی','ك':'ک','ى':'ی','ۀ':'ه','ة':'ه','‌':' ','‏':' ','‎':' ' };
const WORD_CHAR = /[\p{L}\p{N}\p{M}]/u;

/* نرمال‌سازی یک‌به‌یک (طول رشته تغییر نمی‌کند تا هایلایت درست بماند) */
function normalize(s){
  let out = '';
  for(const ch of String(s)){
    if(CHAR_MAP[ch]){ out += CHAR_MAP[ch]; continue; }
    const c = ch.charCodeAt(0);
    if(ch.length === 1 && c >= 0x06F0 && c <= 0x06F9){ out += String(c - 0x06F0); continue; }
    if(ch.length === 1 && c >= 0x0660 && c <= 0x0669){ out += String(c - 0x0660); continue; }
    const l = ch.toLowerCase();
    out += (l.length === ch.length) ? l : ch;
  }
  return out;
}
function wordsOf(norm){
  const out = [];
  let s = -1;
  for(let i = 0; i < norm.length; i++){
    if(WORD_CHAR.test(norm[i])){ if(s < 0) s = i; }
    else if(s >= 0){ out.push({ w:norm.slice(s,i), s, e:i }); s = -1; }
  }
  if(s >= 0) out.push({ w:norm.slice(s), s, e:norm.length });
  return out;
}
function parseQuery(query){
  const raw = normalize(query).trim();
  return { raw, tokens: wordsOf(raw).map(x=>x.w) };
}
/* ایندکس کلمه‌ای که با q شروع می‌شود؛ کلمه‌ی بعد از کلمه‌ی قبلی ترجیح دارد */
function pickWord(words, q, prev){
  if(prev >= -1 && words[prev+1] && words[prev+1].startsWith(q)) return prev+1;
  return words.findIndex(w => w.startsWith(q));
}
/* امتیاز تطابق؛ ۰ یعنی جور نیست */
function scoreEntry(entry, pq){
  if(!pq.raw) return 1;
  const tN = normalize(entry.title), cN = normalize(entry.code);
  if(!pq.tokens.length) return (tN.includes(pq.raw) || cN.includes(pq.raw)) ? 1 : 0;
  const tw = wordsOf(tN).map(x=>x.w), cw = wordsOf(cN).map(x=>x.w);
  let score = 0, prevT = -1, prevC = -1;
  for(let qi = 0; qi < pq.tokens.length; qi++){
    const q = pq.tokens[qi];
    const ti = pickWord(tw, q, prevT);
    const ci = pickWord(cw, q, prevC);
    if(ti < 0 && ci < 0) return 0;
    let s = 10;
    if(ti >= 0){
      s += 5;
      if(tw[ti] === q) s += 3;
      if(qi === 0 && ti === 0) s += 25;
      if(qi > 0 && ti === prevT + 1) s += 20;
      prevT = ti;
    }
    if(ci >= 0){
      s += 3;
      if(cw[ci] === q) s += 2;
      if(qi === 0 && ci === 0) s += 15;
      if(qi > 0 && ci === prevC + 1) s += 15;
      prevC = ci;
    }
    score += s;
  }
  return score;
}
function matchesQuery(entry, query){ return scoreEntry(entry, parseQuery(query)) > 0; }

function highlightInto(el, text, query){
  const pq = parseQuery(query);
  if(!pq.raw){ el.textContent = text; return; }
  const norm = normalize(text);
  const ranges = [];
  if(pq.tokens.length){
    const tokens = [...new Set(pq.tokens)];
    wordsOf(norm).forEach(w=>{
      for(const t of tokens){ if(w.w.startsWith(t)) ranges.push([w.s, w.s + t.length]); }
    });
  }else{
    let i = 0;
    while((i = norm.indexOf(pq.raw, i)) !== -1){ ranges.push([i, i + pq.raw.length]); i += pq.raw.length; }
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
