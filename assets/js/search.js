/* =========================================================
   search.js — جستجوی پیشوندی از ابتدای کلمات + رتبه‌بندی + هایلایت
   - هر توکن جستجو باید ابتدای یک توکن در عنوان/کد/توضیحات باشد
   - به ترتیب ظاهر شدن تطبیق داده می‌شود
   - نتایج رتبه‌بندی می‌شوند (تطبیق در عنوان > کد > توضیحات)
   - تابع هایلایت برای نمایش نتایج
   ========================================================= */

/* ---------- توکن‌سازی ---------- */
function tokenize(str){
  return String(str || '')
    .toLowerCase()
    .split(/[\s,.;:|/\\()[\]{}<>"'`+=*&^%$#@!?~-]+/u)
    .filter(Boolean);
}

/* ---------- ساخت متن قابل جستجو از یک entry ---------- */
function entrySearchSources(entry){
  // عنوان + توضیحات + همهٔ کدهای محیط‌ها
  const codes = entry && entry.environments ? Object.values(entry.environments) : [];
  return {
    title: String(entry?.title || ''),
    notes: String(entry?.notes || ''),
    code: codes.join('\n'),
  };
}

/**
 * تطبیق پیشوندی: هر توکن جستجو باید با ابتدای یک توکن در متن هدف شروع شود،
 * و ترتیب توکن‌های جستجو باید در متن هدف حفظ شود.
 */
export function tokenPrefixMatches(targetTokens, queryTokens){
  if(!queryTokens.length) return true;
  let ti = 0;
  for(const q of queryTokens){
    let found = false;
    while(ti < targetTokens.length){
      if(targetTokens[ti].startsWith(q)){
        found = true;
        ti++;
        break;
      }
      ti++;
    }
    if(!found) return false;
  }
  return true;
}

/* ---------- امتیازدهی ---------- */
function scoreEntry(entry, queryTokens){
  const src = entrySearchSources(entry);
  const titleTokens = tokenize(src.title);
  const codeTokens  = tokenize(src.code);
  const notesTokens = tokenize(src.notes);

  const titleMatch = tokenPrefixMatches(titleTokens, queryTokens);
  const codeMatch  = tokenPrefixMatches(codeTokens, queryTokens);
  const notesMatch = tokenPrefixMatches(notesTokens, queryTokens);

  if(!titleMatch && !codeMatch && !notesMatch) return -1;

  let score = 0;
  if(titleMatch) score += 100;
  if(codeMatch)  score += 50;
  if(notesMatch) score += 20;

  // تطبیق از اولین کلمهٔ عنوان → امتیاز بیشتر
  if(titleTokens.length && queryTokens.length){
    const firstQ = queryTokens[0];
    if(titleTokens[0] && titleTokens[0].startsWith(firstQ)) score += 30;
    // تطبیق کامل عنوان → امتیاز بیشتر
    if(titleTokens.join(' ').startsWith(queryTokens.join(' '))) score += 40;
  }

  // هرچه توکن‌های بیشتری از عنوان تطبیق داده شوند، بهتر
  const matchedInTitle = countPrefixMatches(titleTokens, queryTokens);
  score += matchedInTitle * 5;

  return score;
}

function countPrefixMatches(tokens, queryTokens){
  let ti = 0, count = 0;
  for(const q of queryTokens){
    while(ti < tokens.length){
      if(tokens[ti].startsWith(q)){ count++; ti++; break; }
      ti++;
    }
  }
  return count;
}

/**
 * تابع اصلی تطبیق برای state.js.
 * ورودی: یک entry و رشتهٔ جستجو
 * خروجی: true اگر با جستجو بخواند.
 */
export function matchesQuery(entry, query){
  const q = String(query || '').trim();
  if(!q) return true;
  const queryTokens = tokenize(q);
  if(!queryTokens.length) return true;
  return scoreEntry(entry, queryTokens) >= 0;
}

/**
 * جستجو در آرایه‌ای از entries با رتبه‌بندی.
 * @param {Array} entries
 * @param {string} query
 * @returns {Array} entries مرتب‌شده بر اساس امتیاز
 */
export function searchEntries(entries, query){
  const q = String(query || '').trim();
  if(!q) return entries.slice();

  const queryTokens = tokenize(q);
  if(!queryTokens.length) return entries.slice();

  const scored = [];
  for(const entry of entries){
    const score = scoreEntry(entry, queryTokens);
    if(score >= 0) scored.push({ entry, score });
  }
  scored.sort((a,b)=> b.score - a.score);
  return scored.map(x=> x.entry);
}

/* =========================================================
   هایلایت نتایج
   ========================================================= */

/**
 * یک بخش از متن را با هایلایت توکن‌های جستجو برمی‌گرداند.
 * @param {string} text
 * @param {string} query
 * @returns {DocumentFragment}
 */
export function highlightFragment(text, query){
  const frag = document.createDocumentFragment();
  const str = String(text || '');
  const q = String(query || '').trim();

  if(!q || !str){ frag.append(document.createTextNode(str)); return frag; }

  const queryTokens = tokenize(q);
  if(!queryTokens.length){ frag.append(document.createTextNode(str)); return frag; }

  // پیدا کردن محدودهٔ تطبیق‌ها: هر توکن جستجو که ابتدای یک کلمه در متن باشد
  const lower = str.toLowerCase();
  const ranges = [];
  const wordStartRe = /[A-Za-z0-9_\u0600-\u06FF]/; // تقریبی برای شروع کلمه

  for(const qt of queryTokens){
    let idx = 0;
    while(idx < lower.length){
      const at = lower.indexOf(qt, idx);
      if(at === -1) break;
      const before = at === 0 ? '' : lower[at-1];
      const isWordStart = at === 0 || !wordStartRe.test(before);
      if(isWordStart){
        ranges.push([at, at + qt.length]);
      }
      idx = at + qt.length;
    }
  }

  if(!ranges.length){
    frag.append(document.createTextNode(str));
    return frag;
  }

  // ادغام محدوده‌های هم‌پوشان
  ranges.sort((a,b)=> a[0]-b[0] || a[1]-b[1]);
  const merged = [];
  for(const r of ranges){
    const last = merged[merged.length-1];
    if(last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }

  // ساخت خروجی
  let cursor = 0;
  for(const [start, end] of merged){
    if(start > cursor) frag.append(document.createTextNode(str.slice(cursor, start)));
    const mark = document.createElement('mark');
    mark.className = 'search-hit';
    mark.textContent = str.slice(start, end);
    frag.append(mark);
    cursor = end;
  }
  if(cursor < str.length) frag.append(document.createTextNode(str.slice(cursor)));

  return frag;
}

/**
 * یک نسخهٔ متنی با هایلایت (HTML) — برای مواردی که به رشتهٔ HTML نیاز است.
 * توجه: خروجی escape می‌شود به‌جز تگ <mark>.
 */
export function highlightHtml(text, query){
  const frag = highlightFragment(text, query);
  const tmp = document.createElement('div');
  tmp.append(frag);
  return tmp.innerHTML;
}