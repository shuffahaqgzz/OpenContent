"""Transkrip berwaktu per kata dengan faster-whisper, seluruhnya di laptop.

    python transkrip.py <video atau audio> <hasil.json> [--bahasa id] [--konteks naskah.txt] [--folder-model DIR] [--unduh]

Tanpa --unduh, model yang belum ada tidak diambil dari internet dan skrip berhenti dengan pesan.
Hasilnya memuat `words`, `lines`, dan `segments` supaya bisa dibaca alat lain juga.
"""
import argparse
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("media")
    ap.add_argument("keluar")
    ap.add_argument("--bahasa", default="id")
    ap.add_argument("--konteks")
    ap.add_argument("--model", default="large-v3-turbo")
    ap.add_argument("--folder-model")
    ap.add_argument("--unduh", action="store_true")
    a = ap.parse_args()

    from faster_whisper import WhisperModel
    try:
        model = WhisperModel(a.model, device="cpu", compute_type="int8", cpu_threads=max(4, (os.cpu_count() or 4) // 2),
                             download_root=a.folder_model, local_files_only=not a.unduh)
    except Exception as e:
        if a.unduh:
            raise
        sys.exit(f"Model Whisper {a.model} belum ada di laptop ini ({type(e).__name__}).")

    konteks = None
    if a.konteks:
        with open(a.konteks, encoding="utf-8") as f:
            konteks = f.read().strip()[:600] or None
    bagian, info = model.transcribe(a.media, language=a.bahasa, word_timestamps=True, vad_filter=True, beam_size=5,
                                    initial_prompt=konteks, condition_on_previous_text=False)
    segmen, kata = [], []
    for s in bagian:
        isi = [{"word": w.word, "text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "yakin": round(w.probability, 2)} for w in (s.words or [])]
        segmen.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip(), "words": isi})
        kata += [{"text": w["text"], "start": w["start"], "end": w["end"], "yakin": w["yakin"]} for w in isi if w["text"]]
    with open(a.keluar, "w", encoding="utf-8") as f:
        json.dump({"engine": f"faster-whisper {a.model}", "bahasa": info.language, "durasi": round(info.duration, 3), "words": kata,
                   "lines": [{k: s[k] for k in ("start", "end", "text")} for s in segmen], "segments": segmen}, f, ensure_ascii=False, indent=1)
    print(json.dumps({"kata": len(kata), "durasi": round(info.duration, 1)}))


main()
