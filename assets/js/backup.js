/* =========================================================
   backup.js — خروجی و ورودی بکاپ
   - JSON کامل (environments + lists + entries)
   - Markdown خوانا برای مرور/اشتراک‌گذاری
   - ایمپورت JSON و Markdown
   ========================================================= */

import * as state from './state.js';
import * as db from './db.js';

/* =========================================================
   خروجی JSON
   ========================================================= */
export function exportJSON(){
  const payload = {
    app: 'Terminal Commands',
    version: 5,
    exportedAt: new Date().toISOString(),
    environments: state.state.environments,
    lists: state.state.lists,
    entries: state.state.entries,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `terminal-commands-backup-${dateStamp()}.json`);
}

/* =========================================================
   خروجی Markdown
   ساختار:
   # Terminal Commands Backup
   > version / date

   ## محیط‌ها
   | ID | نام | آیکون |

   ## فهرست‌ها
   | ID | نام | رنگ |

   ## دستورات
   ### عنوان
   - فهرست‌ها: ...
   - تگ‌ها: ...
   - توضیحات: ...

   #### Termux