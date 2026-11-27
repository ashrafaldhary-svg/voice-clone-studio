import { client } from "https://cdn.jsdelivr.net/npm/@gradio/client@1.13.0/dist/index.min.js";

// ---------------------------------------------------------------------------
// Configuration: the Hugging Face Space running the XTTS backend.
// Change this after you deploy your own Space (see README), or use the
// "advanced settings" field in the UI - it is saved in the browser.
// ---------------------------------------------------------------------------
const DEFAULT_SPACE = "YOUR_HF_USERNAME/voice-clone-api";

const LANG_LABELS = {
  ar: "Arabic (العربية)",
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  tr: "Turkish",
  ru: "Russian",
  "zh-cn": "Chinese",
};

const $ = (id) => document.getElementById(id);
const recordBtn = $("recordBtn");
const recordTimer = $("recordTimer");
const fileInput = $("fileInput");
const samplePlayer = $("samplePlayer");
const textInput = $("textInput");
const langSelect = $("langSelect");
const generateBtn = $("generateBtn");
const statusBox = $("status");
const resultCard = $("resultCard");
const resultPlayer = $("resultPlayer");
const downloadLink = $("downloadLink");
const spaceInput = $("spaceInput");

let voiceBlob = null;
let mediaRecorder = null;
let recordedChunks = [];
let timerInterval = null;

spaceInput.value = localStorage.getItem("vc_space") || "";
spaceInput.addEventListener("change", () => {
  localStorage.setItem("vc_space", spaceInput.value.trim());
});

function showStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.remove("hidden");
  statusBox.classList.toggle("error", isError);
}

function hideStatus() {
  statusBox.classList.add("hidden");
}

function setVoiceSample(blob) {
  voiceBlob = blob;
  samplePlayer.src = URL.createObjectURL(blob);
  samplePlayer.classList.remove("hidden");
}

// ------------------------------ recording ---------------------------------
recordBtn.addEventListener("click", async () => {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (e) => recordedChunks.push(e.data);
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(timerInterval);
      recordBtn.textContent = "⏺ بدء التسجيل";
      recordBtn.classList.remove("recording");
      recordTimer.classList.add("hidden");
      const type = mediaRecorder.mimeType || "audio/webm";
      setVoiceSample(new Blob(recordedChunks, { type }));
    };
    mediaRecorder.start();
    recordBtn.textContent = "⏹ إيقاف التسجيل";
    recordBtn.classList.add("recording");
    recordTimer.classList.remove("hidden");
    let seconds = 0;
    recordTimer.textContent = "00:00";
    timerInterval = setInterval(() => {
      seconds += 1;
      const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
      const ss = String(seconds % 60).padStart(2, "0");
      recordTimer.textContent = `${mm}:${ss}`;
    }, 1000);
  } catch (err) {
    showStatus("تعذّر الوصول إلى الميكروفون: " + err.message, true);
  }
});

// ------------------------------- upload -----------------------------------
fileInput.addEventListener("change", () => {
  if (fileInput.files && fileInput.files[0]) {
    setVoiceSample(fileInput.files[0]);
  }
});

// ------------------------------ generation --------------------------------
generateBtn.addEventListener("click", async () => {
  const text = textInput.value.trim();
  if (!voiceBlob) {
    showStatus("الرجاء تسجيل أو رفع عينة صوتية أولاً.", true);
    return;
  }
  if (!text) {
    showStatus("الرجاء كتابة النص المراد نطقه.", true);
    return;
  }
  const spaceName = (spaceInput.value.trim() || DEFAULT_SPACE).trim();
  if (spaceName.includes("YOUR_HF_USERNAME")) {
    showStatus(
      "يجب أولاً نشر الخادم الخلفي على Hugging Face ثم كتابة اسمه في الإعدادات المتقدمة بالأسفل (راجع ملف README).",
      true
    );
    return;
  }

  generateBtn.disabled = true;
  resultCard.classList.add("hidden");
  showStatus("⏳ جارٍ الاتصال بخادم الذكاء الاصطناعي... (أول تشغيل قد يستغرق بضع دقائق لتحميل النموذج)");

  try {
    const app = await client(spaceName);
    showStatus("🎧 جارٍ استنساخ الصوت... قد يستغرق الأمر من دقيقة إلى عدة دقائق على الخادم المجاني، لا تغلق الصفحة.");

    const langLabel = LANG_LABELS[langSelect.value] || "Arabic (العربية)";
    const result = await app.predict("/clone_voice", [text, voiceBlob, langLabel]);

    const fileData = result.data && result.data[0];
    const url = fileData && (fileData.url || fileData.path);
    if (!url) {
      throw new Error("لم يصل رد صالح من الخادم.");
    }
    resultPlayer.src = url;
    downloadLink.href = url;
    resultCard.classList.remove("hidden");
    showStatus("✅ تم استنساخ الصوت بنجاح! استمع إلى النتيجة بالأسفل.");
  } catch (err) {
    console.error(err);
    showStatus("حدث خطأ أثناء الاستنساخ: " + (err.message || err), true);
  } finally {
    generateBtn.disabled = false;
  }
});

hideStatus();
