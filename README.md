# سَديم · Sadeem

موقع هادئ ثنائي اللغة: بطاقات تأمل، أذكار، عادات، وسديم ينمو. المبدأ: **بياناتك على جهازك**.

## البنية
- `public/` الموقع: `index.html` + `js/part1..4.js` (كود الموقع مقسّم لسهولة التحديث) + PWA.
- `src/index.js` الـWorker: يخدم الموقع + واجهات `/api/report` و`/api/feedback` و`/api/usage`.
- `schema.sql` جداول قاعدة D1 `sadeem-db` (موجودة فعلًا على حساب Cloudflare).
- `wrangler.jsonc` إعدادات النشر (قاعدة البيانات + حد المعدّل).
- `tests/worker.test.mjs` اختبار الـWorker: `node tests/worker.test.mjs`.
- `netlify.toml` للنسخة الاحتياطية على Netlify (موقع فقط، بدون API).

## الخصوصية
لا حسابات، لا كوكيز، لا تخزين لعنوان IP. الخادم يستقبل فقط ما يختار الزائر إرساله:
بلاغ/اقتراح/رسالة (النص + اللغة + التاريخ)، ونتيجة مجهولة (أي بطاقة + هل شعر بخفّة) إن كان خيار «ساعد في تحسين سَديم» مفعّلًا.
وعند تفعيل الخيار، يُرسل مرة يوميًا مفتاح الزر الأكثر استخدامًا ومفتاح القسم الأكثر استخدامًا فقط، دون معلومات شخصية.

## أين أجد البلاغات والاقتراحات؟ (خطوة بخطوة)
1. ادخل لوحة Cloudflare: https://dash.cloudflare.com
2. من القائمة الجانبية: **Storage & databases** ثم **D1 SQL database**.
3. اضغط على قاعدة **sadeem-db**.
4. **لقراءة الرسائل بسرعة:** تبويب **Tables** ← اختر جدول **reports** ← ستظهر الصفوف.
5. **للفلترة والبحث:** تبويب **Console** والصق أحد الاستعلامات ثم **Execute**:

```sql
-- آخر 50 رسالة
SELECT id, day, kind, lang, msg FROM reports ORDER BY id DESC LIMIT 50;

-- الاقتراحات فقط 💡
SELECT id, day, lang, msg FROM reports WHERE kind = 'idea' ORDER BY id DESC;

-- المشاكل التقنية فقط 👾
SELECT id, day, lang, msg FROM reports WHERE kind = 'report' ORDER BY id DESC;

-- الرسائل العامة 📝
SELECT id, day, lang, msg FROM reports WHERE kind = 'message' ORDER BY id DESC;

-- رسائل اليوم فقط
SELECT id, kind, msg FROM reports WHERE day = date('now') ORDER BY id DESC;

-- إحصاءات النتائج المجهولة: كم مرة شعر الزوار بخفّة لكل بطاقة
SELECT card, result, COUNT(*) AS n FROM feedback GROUP BY card, result;

-- أكثر الأقسام استخدامًا
SELECT sec, COUNT(*) AS n FROM usage GROUP BY sec ORDER BY n DESC;

-- أكثر الأزرار استخدامًا
SELECT btn, COUNT(*) AS n FROM usage GROUP BY btn ORDER BY n DESC;

-- بعد معالجة رسالة يمكنك حذفها (غيّر الرقم)
DELETE FROM reports WHERE id = 12;
```

معنى عمود `kind`: `idea` اقتراح 💡 · `report` مشكلة تقنية 👾 · `message` رسالة 📝.
وعمود `day` تاريخ اليوم فقط (بدون ساعة)، و`lang` لغة الواجهة (`ar` أو `en`).

> نصيحة: خذ نسخة احتياطية من الجدول بين وقت وآخر (زر Export في لوحة D1)، علمًا بأن D1 يحتفظ بإمكانية الاسترجاع لآخر 7 أيام على الخطة المجانية (Time Travel).

## النشر
1. المستودع خاص على GitHub (الفرع `main` هو الذي يُنشر).
2. Cloudflare: Workers & Pages ← Create ← Import a repository ← `sadeem` (اسم المشروع `sadeem`، أمر النشر `npx wrangler deploy`).
3. Netlify (احتياطي): Add new site ← Import from Git ← نفس المستودع، النشر من `public`.
4. دومين واحد فقط للجمهور (من Cloudflare DNS) حتى لا تضيع بيانات الزوار المحفوظة على أجهزتهم.