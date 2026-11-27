import os

# Agree to the Coqui XTTS community license (required for non-interactive download)
os.environ["COQUI_TOS_AGREED"] = "1"

import tempfile

try:
    import spaces
except ImportError:
    class spaces:
        @staticmethod
        def GPU(fn=None, duration=None):
            if fn is None:
                return lambda f: f
            return fn

import gradio as gr
import gradio_client.utils as client_utils

# Patch gradio_client bug where boolean schema causes TypeError in pydantic/fastapi
_orig_json_schema = client_utils._json_schema_to_python_type


def _safe_json_schema(schema, defs=None):
    if isinstance(schema, bool):
        return "bool"
    return _orig_json_schema(schema, defs)


client_utils._json_schema_to_python_type = _safe_json_schema

if hasattr(client_utils, "get_type"):
    _orig_get_type = client_utils.get_type

    def _safe_get_type(schema):
        if isinstance(schema, bool):
            return "bool"
        return _orig_get_type(schema)

    client_utils.get_type = _safe_get_type

import torch

# torch >= 2.6 defaults to weights_only=True which breaks loading the XTTS
# checkpoint. The model is the official trusted Coqui checkpoint, so it is
# safe to allow full unpickling here.
_orig_torch_load = torch.load


def _trusted_load(*args, **kwargs):
    kwargs.setdefault("weights_only", False)
    return _orig_torch_load(*args, **kwargs)


torch.load = _trusted_load

from TTS.api import TTS  # noqa: E402

MODEL_NAME = "tts_models/multilingual/multi-dataset/xtts_v2"

print("Loading XTTS v2 model (first run downloads ~2GB)...")
tts = TTS(MODEL_NAME, gpu=False)
print("Model loaded.")

LANGUAGES = {
    "Arabic (العربية)": "ar",
    "English": "en",
    "Spanish": "es",
    "French": "fr",
    "German": "de",
    "Italian": "it",
    "Portuguese": "pt",
    "Polish": "pl",
    "Turkish": "tr",
    "Russian": "ru",
    "Dutch": "nl",
    "Czech": "cs",
    "Chinese": "zh-cn",
    "Japanese": "ja",
    "Korean": "ko",
    "Hindi": "hi",
}


@spaces.GPU(duration=120)
def clone_voice(text, speaker_wav, language_label):
    """Clone the voice in `speaker_wav` and speak `text` with it."""
    if speaker_wav is None:
        raise gr.Error("Please provide a reference voice sample (record or upload).")
    if not text or not text.strip():
        raise gr.Error("Please enter the text you want spoken.")

    language = LANGUAGES.get(language_label, "ar")

    if torch.cuda.is_available():
        tts.to("cuda")

    out_path = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    tts.tts_to_file(
        text=text.strip(),
        speaker_wav=speaker_wav,
        language=language,
        file_path=out_path,
    )
    return out_path


demo = gr.Interface(
    fn=clone_voice,
    inputs=[
        gr.Textbox(
            label="Text to speak / النص المراد نطقه",
            lines=4,
            placeholder="اكتب هنا النص الذي تريد سماعه بصوت المتحدث...",
        ),
        gr.Audio(
            label="Reference voice sample / عينة الصوت المرجعية",
            sources=["upload", "microphone"],
            type="filepath",
        ),
        gr.Dropdown(
            label="Language / اللغة",
            choices=list(LANGUAGES.keys()),
            value="Arabic (العربية)",
        ),
    ],
    outputs=gr.Audio(label="Cloned voice / الصوت المستنسخ", type="filepath"),
    title="Voice Clone Studio API",
    description=(
        "Clone any voice from a short sample (6+ seconds recommended) and make it "
        "say anything. Powered by Coqui XTTS v2. Use only voices you have consent to clone."
    ),
    api_name="clone_voice",
    allow_flagging="never",
)

if __name__ == "__main__":
    demo.launch()
