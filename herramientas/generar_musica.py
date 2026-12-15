# Genera la canción de la radio (assets/musica/radio.wav): rock urbano en chiptune, composición original.
# Uso (desde la carpeta "Juego R"):  python herramientas/generar_musica.py      (necesita numpy: pip install numpy)
# Puedes sustituir assets/musica/radio.wav por cualquier otra canción (mismo nombre).
#
# "Calle sin farolas" — La menor, 104 bpm. Guitarra rasgada con power chords, bajo, batería y una voz cantada
# por un pulso cuadrado. Estructura: intro - estrofa - estribillo - estrofa - estribillo - final.
import os, wave
import numpy as np

SR = 22050
BPM = 104
NEGRA = 60 / BPM
COMPAS = 4 * NEGRA
rng = np.random.default_rng(3)

def hz(midi): return 440.0 * 2 ** ((midi - 69) / 12)

def env(n, ataque=0.005, caida=0.2, sostener=1.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-t / max(caida, 1e-4))
    return e * sostener

def pulso(f, dur, ciclo=0.5, vib=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    fase = np.cumsum(np.full(n, f) * (1 + vib * np.sin(2 * np.pi * 5.5 * t)) / SR)
    return np.where((fase % 1) < ciclo, 1.0, -1.0)

def triangulo(f, dur):
    n = int(dur * SR); fase = (np.arange(n) * f / SR) % 1
    return 4 * np.abs(fase - 0.5) - 1

def ruido(dur, paso=1):
    n = int(dur * SR); r = rng.uniform(-1, 1, n // paso + 1)
    return np.repeat(r, paso)[:n]

# ---------- Armonía (original) ----------
# Cada compás: acorde (raíz midi, "m" menor / "M" mayor / "5" quinta).
INTRO      = [("A", 45), ("F", 41), ("G", 43), ("E", 40)]
ESTROFA    = [("A", 45), ("A", 45), ("F", 41), ("G", 43), ("A", 45), ("C", 48), ("G", 43), ("E", 40)]
ESTRIBILLO = [("D", 50), ("A", 45), ("F", 41), ("E", 40), ("D", 50), ("A", 45), ("G", 43), ("E", 40)]
FINAL      = [("F", 41), ("G", 43), ("A", 45), ("A", 45)]
ESTRUCTURA = [("intro", INTRO), ("estrofa", ESTROFA), ("estribillo", ESTRIBILLO),
              ("estrofa", ESTROFA), ("estribillo", ESTRIBILLO), ("final", FINAL)]

# ---------- Melodías (originales): (nota midi o None, duración en negras) ----------
MEL_ESTROFA = [
    [(None, 1), (69, 0.5), (72, 0.5), (74, 1), (72, 1)],
    [(71, 1.5), (69, 0.5), (67, 1), (69, 1)],
    [(None, 1), (69, 0.5), (72, 0.5), (77, 1), (76, 1)],
    [(74, 2), (71, 1), (None, 1)],
    [(None, 0.5), (76, 0.5), (76, 0.5), (74, 0.5), (72, 1), (74, 1)],
    [(76, 1.5), (79, 0.5), (76, 1), (72, 1)],
    [(74, 1), (71, 1), (67, 1), (71, 1)],
    [(68, 3), (None, 1)],
]
MEL_ESTRIBILLO = [
    [(74, 1), (77, 1), (81, 1.5), (79, 0.5)],
    [(76, 2), (72, 1), (76, 1)],
    [(77, 1), (76, 0.5), (74, 0.5), (72, 1), (69, 1)],
    [(71, 1), (68, 1), (64, 2)],
    [(74, 1), (77, 1), (81, 1), (83, 1)],
    [(84, 1.5), (81, 0.5), (76, 2)],
    [(79, 1), (77, 0.5), (76, 0.5), (74, 1), (71, 1)],
    [(69, 3), (None, 1)],
]

def mezclar(destino, sonido, inicio, vol):
    i = int(inicio * SR); f = min(len(destino), i + len(sonido))
    destino[i:f] += sonido[: f - i] * vol

total = sum(len(c) for _, c in ESTRUCTURA) * COMPAS + 1.5
gtr = np.zeros(int(total * SR)); bajo = np.zeros_like(gtr); bat = np.zeros_like(gtr); voz = np.zeros_like(gtr)

def power_chord(raiz, dur, mute):
    s = sum(pulso(hz(raiz + i), dur, 0.125) for i in (12, 19, 24)) / 3
    s = np.tanh(s * 3)                     # saturación: guitarra "rasgada"
    return s * env(len(s), 0.002, 0.08 if mute else 0.6)

t = 0.0
for nombre, compases in ESTRUCTURA:
    for c, (_, raiz) in enumerate(compases):
        inicio = t
        # Guitarra: rasgueo de corcheas, con apagados (palm mute) en la estrofa.
        patron = [1, 0, 1, 1, 0, 1, 1, 1] if nombre != "estrofa" else [1, 1, 0, 1, 1, 0, 1, 1]
        for k, abierta in enumerate(patron):
            mute = nombre == "estrofa" and not abierta
            if nombre == "intro" and k % 2: continue
            dur = NEGRA * (0.5 if mute or k < 7 else 0.5)
            mezclar(gtr, power_chord(raiz, dur, mute), inicio + k * NEGRA / 2, 0.30 if mute else 0.34)
        # Bajo: corcheas a la raíz, con la quinta al final del compás.
        if nombre != "intro":
            for k in range(8):
                nota = raiz - 12 + (7 if k == 6 else 0)
                b = triangulo(hz(nota), NEGRA / 2 * 0.9) * env(int(NEGRA / 2 * 0.9 * SR), 0.003, 0.4)
                mezclar(bajo, b, inicio + k * NEGRA / 2, 0.55)
        # Batería: bombo 1 y 3 (+ corchea antes del 3), caja 2 y 4, charles en corcheas.
        if nombre != "intro" or c >= 2:
            for k in range(8):
                pos = inicio + k * NEGRA / 2
                if k in (0, 3, 4) or (nombre == "estribillo" and k == 7):
                    n = int(0.15 * SR); tt = np.arange(n) / SR
                    bombo = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-tt * 25) + 45) / SR) * env(n, 0.001, 0.08)
                    mezclar(bat, bombo, pos, 0.9)
                if k in (2, 6):
                    mezclar(bat, ruido(0.14, 2) * env(int(0.14 * SR), 0.001, 0.05), pos, 0.5)
                mezclar(bat, ruido(0.03, 1) * env(int(0.03 * SR), 0.001, 0.01), pos, 0.18)
        # Voz (melodía).
        mel = MEL_ESTROFA if nombre == "estrofa" else MEL_ESTRIBILLO if nombre == "estribillo" else None
        if mel:
            pos = inicio
            for nota, negras in mel[c]:
                dur = negras * NEGRA
                if nota is not None:
                    s = pulso(hz(nota), dur * 0.95, 0.5 if nombre == "estrofa" else 0.25, vib=0.006)
                    mezclar(voz, s * env(len(s), 0.01, 1.2), pos, 0.22)
                pos += dur
        t += COMPAS

mezcla = gtr + bajo + bat + voz
mezcla = np.tanh(mezcla * 0.9)
# Fundido corto al final para que el bucle no dé un chasquido.
n = int(0.6 * SR); mezcla[-n:] *= np.linspace(1, 0, n)
ruta = os.path.join(os.path.dirname(__file__), "..", "assets", "musica", "radio.wav")
os.makedirs(os.path.dirname(ruta), exist_ok=True)
with wave.open(ruta, "wb") as w:
    w.setnchannels(1); w.setsampwidth(1); w.setframerate(SR)
    w.writeframes((128 + 127 * np.clip(mezcla, -1, 1)).astype(np.uint8).tobytes())
print("ok", ruta, f"{len(mezcla) / SR:.1f} s")
