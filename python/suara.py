"""Suara sementara berbahasa Indonesia dengan Piper, seluruhnya di laptop. Untuk mengukur waktu, bukan untuk tayang.

    python suara.py <model.onnx> <naskah.txt> <hasil.wav> [--laju 1.0]

Baris kosong di naskah menjadi jeda antar bagian.
"""
import argparse
import json
import re
import sys
import wave

sys.stdout.reconfigure(encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("model")
    ap.add_argument("naskah")
    ap.add_argument("keluar")
    ap.add_argument("--laju", type=float, default=1.0)
    a = ap.parse_args()
    from piper import PiperVoice, SynthesisConfig
    suara = PiperVoice.load(a.model)
    with open(a.naskah, encoding="utf-8") as f:
        bagian = [b.strip() for b in re.split(r"\n\s*\n", f.read()) if b.strip()]
    if not bagian:
        sys.exit("Naskahnya kosong.")
    laju_sampel = suara.config.sample_rate
    atur = SynthesisConfig(length_scale=1 / max(0.5, min(2.0, a.laju)))
    waktu, posisi = [], 0
    with wave.open(a.keluar, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(laju_sampel)
        for i, b in enumerate(bagian):
            if i:
                w.writeframes(b"\0\0" * int(laju_sampel * 0.35))
                posisi += int(laju_sampel * 0.35)
            mulai = posisi
            for p in suara.synthesize(b, syn_config=atur):
                w.writeframes(p.audio_int16_bytes)
                posisi += len(p.audio_int16_bytes) // 2
            waktu.append({"mulai": round(mulai / laju_sampel, 2), "selesai": round(posisi / laju_sampel, 2)})
    print(json.dumps({"durasi": round(posisi / laju_sampel, 2), "bagian": waktu}))


main()
