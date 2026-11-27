# 🎙️ استوديو استنساخ الصوت — Voice Clone Studio

تطبيق ويب يقوم بالتدريب على صوت أي شخص (من عينة قصيرة) ثم محاكاة نفس النبرة والصوت
لنطق أي نص تكتبه — يدعم العربية و١٥ لغة أخرى عبر نموذج **XTTS v2** مفتوح المصدر.

A web app that clones a voice from a short sample and speaks any text with the same
tone and voice — powered by the open-source **Coqui XTTS v2** model (Arabic + 15 languages).

> ⚖️ **تنبيه أخلاقي:** استخدم هذا التطبيق فقط مع الأصوات التي تملك موافقة صريحة على
> استنساخها (صوتك الشخصي أو بإذن صاحب الصوت).

---

## 🏗 البنية المعمارية

```
┌────────────────────────┐        ┌─────────────────────────────┐
│   الواجهة الأمامية      │  HTTP  │      الخادم الخلفي (AI)      │
│  GitHub Pages (مجاني)   │ ─────▶ │  Hugging Face Space (مجاني)  │
│  frontend/ (HTML+JS)    │ ◀───── │  backend/ (XTTS v2 + Gradio) │
└────────────────────────┘  ملف   └─────────────────────────────┘
                            صوتي
```

لماذا؟ لأن GitHub Pages يستضيف مواقع ثابتة فقط ولا يوفر معالجات لتشغيل نماذج
الذكاء الاصطناعي — لذا يعمل النموذج على الحوسبة المجانية لمنصة Hugging Face،
بينما يتكفل GitHub بالكود والواجهة والنشر التلقائي عبر Actions.

## 🚀 خطوات التشغيل الكاملة

### ١) نشر الخادم الخلفي على Hugging Face (٥ دقائق، مجاناً)

1. أنشئ حساباً مجانياً على [huggingface.co](https://huggingface.co/join)
2. اذهب إلى [إنشاء مساحة جديدة](https://huggingface.co/new-space):
   - الاسم: `voice-clone-api`
   - اختر **SDK = Gradio** ثم **Create Space**
3. افتح تبويب **Files** داخل المساحة وارفع الملفات الثلاثة من مجلد `backend/`:
   - `app.py`
   - `requirements.txt`
   - `README-space.md` ← **أعد تسميته إلى `README.md`** أثناء الرفع
4. انتظر ٥–١٠ دقائق حتى يبني الخادم ويحمّل النموذج (أول مرة فقط)

### ٢) ربط الواجهة بالخادم

افتح ملف `frontend/app.js` وغيّر السطر:

```js
const DEFAULT_SPACE = "YOUR_HF_USERNAME/voice-clone-api";
```

إلى اسم حسابك في Hugging Face، مثلاً:

```js
const DEFAULT_SPACE = "ahmed123/voice-clone-api";
```

ثم ادفع التعديل إلى GitHub — سيتم تحديث الموقع تلقائياً عبر GitHub Actions.

### ٣) تفعيل GitHub Pages (مرة واحدة فقط)

في إعدادات المستودع: **Settings → Pages → Source = GitHub Actions**

بعدها سيكون التطبيق متاحاً على الرابط:

```
https://ashrafaldhary-svg.github.io/voice-clone-studio/
```

## 📂 بنية المشروع

```
voice-clone-studio/
├── backend/                 # خادم الذكاء الاصطناعي (يُرفع على Hugging Face)
│   ├── app.py               #   تطبيق Gradio + نموذج XTTS v2
│   ├── requirements.txt     #   الاعتماديات
│   └── README-space.md      #   إعدادات المساحة (يُرفع باسم README.md)
├── frontend/                # الواجهة العربية (تُستضاف على GitHub Pages)
│   ├── index.html
│   ├── style.css
│   └── app.js
└── .github/workflows/
    └── pages.yml            # نشر تلقائي للواجهة عند كل تحديث
```

## 🌐 اللغات المدعومة

العربية، الإنجليزية، الفرنسية، الإسبانية، الألمانية، التركية، الروسية، الصينية
وغيرها (١٦ لغة إجمالاً في الخادم الخلفي).

## ⚠️ ملاحظات

- الخطة المجانية في Hugging Face تعمل على **CPU** فقط، لذا قد يستغرق توليد
  الجملة الواحدة من دقيقة إلى عدة دقائق. يمكن الترقية إلى GPU لاحقاً إن رغبت.
- الخادم المجاني قد "ينام" بعد ٤٨ ساعة من عدم الاستخدام — أول طلب بعدها يوقظه
  ويستغرق وقتاً أطول.
- جودة الاستنساخ تتحسن كلما كانت العينة أوضح وأطول (٦–٣٠ ثانية بدون موسيقى أو ضجيج).

## 📄 الرخصة

الكود تحت رخصة MIT. نموذج XTTS v2 يخضع لرخصة
[Coqui Public Model License](https://coqui.ai/cpml).
