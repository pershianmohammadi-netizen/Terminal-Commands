# Terminal-Commands

دفترچه دستورات ترمینال (Termux + PowerShell) — وب‌اپ آفلاین، فارسی، RTL.

## ساختار

```text
Terminal-Commands/
├── index.html                 ← فقط ساختار صفحه
├── assets/
│   ├── css/
│   │   ├── themes.css         ← فونت وزیرمتن + تم شب/روز
│   │   ├── style.css          ← ظاهر کلی رابط
│   │   └── responsive.css     ← موبایل/دسکتاپ
│   ├── js/
│   │   ├── storage.js         ← localStorage + فهرست‌های اولیه
│   │   ├── theme.js           ← دکمه گوشه‌ای شب/روز
│   │   ├── search.js          ← جستجوی substring + هایلایت
│   │   ├── categories.js      ← فهرست‌ها، تگ‌ها، رنگ عنوان
│   │   ├── commands.js        ← رندر دستورها + ویرایشگر + کپی
│   │   ├── backup.js          ← خروجی/ورودی Markdown
│   │   └── app.js             ← راه‌اندازی و رویدادها
│   └── fonts/Vazirmatn/       ← فونت آفلاین (اختیاری)
└── README.md
```

## اجرا

فایل‌ها را کنار هم نگه دار و `index.html` را در مرورگر باز کن. بدون سرور، بدون build.

## فونت آفلاین

سه فایل زیر را از releases ریپوی rastikerdar/vazirmatn دانلود و در `assets/fonts/Vazirmatn/` بگذار:
`Vazirmatn-Regular.woff2` · `Vazirmatn-Light.woff2` · `Vazirmatn-Bold.woff2`
بدون آن‌ها، فونت از CDN لود می‌شود (نیاز به اینترنت).

## بکاپ

خروجی `.md` (جدول دستور/کاربرد + متادیتای نامرئی برای بازیابی کامل تگ‌ها و رنگ‌ها).
ایمپورت: همان `.md`، هر Markdown جدولی مشابه، یا JSON نسخه قدیمی.