# Genera la música de combate original (composición propia, chiptune) que suena cuando no están los mp3
# de Vicente (por ejemplo en la versión publicada en GitHub Pages):
#   assets/musica/combate_romi_original.wav          "Lápices en guardia"  (final 1, Mi menor, 148 bpm)
#   assets/musica/combate_romi_furiosa_original.wav  "Tinta hirviendo"     (final 2, Re menor, 172 bpm)
# Uso (desde la carpeta "Juego R"):  python herramientas/generar_musica_combate.py   (necesita numpy)
# Los dos temas son bucles exactos: la cola del final se suma al principio para que no haya corte.
import os, wave
import numpy as np

SR = 22050

def hz(midi): return 440.0 * 2 ** ((midi - 69) / 12)

def env(n, ataque=0.005, caida=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-t / max(caida, 1e-4))

def pulso(f, dur, ciclo=0.5, vib=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    fase = np.cumsum(np.full(n, f) * (1 + vib * np.sin(2 * np.pi * 6 * t)) / SR)
    return np.where((fase % 1) < ciclo, 1.0, -1.0)

def triangulo(f, dur):
    n = int(dur * SR); fase = (np.arange(n) * f / SR) % 1
    return 4 * np.abs(fase - 0.5) - 1

def componer(nombre, bpm, progresion, melodia, rng_semilla, furiosa):
    rng = np.random.default_rng(rng_semilla)
    negra = 60 / bpm; compas = 4 * negra
    largo = len(progresion) * compas
    n = int(round(largo * SR))
    pista = np.zeros(n + int(2 * SR))  # margen para las colas; luego se pliega al principio

    def mezclar(sonido, inicio, vol):
        i = int(inicio * SR); f = min(len(pista), i + len(sonido))
        pista[i:f] += sonido[: f - i] * vol

    def ruido(dur, paso=1):
        m = int(dur * SR); r = rng.uniform(-1, 1, m // paso + 1)
        return np.repeat(r, paso)[:m]

    for c, (raiz, menor) in enumerate(progresion):
        t0 = c * compas
        tercera = 3 if menor else 4
        # Arpegio rápido en semicorcheas (pulso fino): raíz, tercera, quinta, octava.
        arp = [0, tercera, 7, 12, 7, tercera, 0, 7] * 2
        if furiosa: arp = [0, 12, tercera + 12, 7, 0, 12, 7 + 12, tercera + 12] * 2
        for k, iv in enumerate(arp):
            d = negra / 4
            s = pulso(hz(raiz + 24 + iv), d * 0.9, 0.125) * env(int(d * 0.9 * SR), 0.002, 0.06)
            mezclar(s, t0 + k * d, 0.10)
        # Bajo: corcheas galopantes (raíz y octava).
        for k in range(8):
            nota = raiz + (12 if k % 2 else 0)
            if furiosa and k in (6, 7): nota = raiz + (10 if k == 6 else 11)
            d = negra / 2 * 0.85
            mezclar(triangulo(hz(nota), d) * env(int(d * SR), 0.002, 0.3), t0 + k * negra / 2, 0.55)
        # Batería: bombo, caja y charles.
        for k in range(8):
            pos = t0 + k * negra / 2
            bombo = (0, 3, 4, 7) if furiosa else (0, 3, 4)
            if k in bombo:
                m = int(0.14 * SR); tt = np.arange(m) / SR
                b = np.sin(2 * np.pi * np.cumsum(130 * np.exp(-tt * 28) + 45) / SR) * env(m, 0.001, 0.07)
                mezclar(b, pos, 0.85)
            if k in (2, 6):
                mezclar(ruido(0.13, 2) * env(int(0.13 * SR), 0.001, 0.05), pos, 0.45)
            mezclar(ruido(0.025) * env(int(0.025 * SR), 0.001, 0.008), pos, 0.15)
            if furiosa:
                mezclar(ruido(0.02) * env(int(0.02 * SR), 0.001, 0.006), pos + negra / 4, 0.10)
        # Melodía principal (pulso cuadrado con un poco de vibrato).
        pos = t0
        for nota, negras in melodia[c % len(melodia)]:
            d = negras * negra
            if nota is not None:
                s = pulso(hz(nota), d * 0.92, 0.25 if not furiosa else 0.5, vib=0.005)
                mezclar(s * env(len(s), 0.006, 0.9), pos, 0.20)
                if furiosa:  # doblada una octava abajo, más agresiva
                    s2 = pulso(hz(nota - 12), d * 0.92, 0.125)
                    mezclar(s2 * env(len(s2), 0.006, 0.9), pos, 0.08)
            pos += d

    # Bucle: la cola que sobra tras el final se suma al principio.
    cola = pista[n:]
    pista = pista[:n].copy()
    pista[: len(cola)] += cola[: n]
    mezcla = np.tanh(pista * (1.0 if not furiosa else 1.25))
    ruta = os.path.join(os.path.dirname(__file__), "..", "assets", "musica", f"{nombre}.wav")
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1); w.setsampwidth(1); w.setframerate(SR)
        w.writeframes((128 + 127 * np.clip(mezcla, -1, 1)).astype(np.uint8).tobytes())
    print("ok", os.path.normpath(ruta), f"{len(mezcla) / SR:.1f} s")

# ---------- "Lápices en guardia" (Romi, final 1): Mi menor, 148 bpm ----------
PROG_ROMI = [(40, True), (40, True), (36, False), (38, False),
             (40, True), (43, False), (38, False), (35, False)] * 2
MEL_ROMI = [
    [(76, 1), (79, 0.5), (78, 0.5), (76, 1), (71, 1)],
    [(74, 0.5), (76, 0.5), (74, 0.5), (71, 0.5), (67, 1), (71, 1)],
    [(72, 1.5), (71, 0.5), (72, 1), (76, 1)],
    [(74, 2), (None, 1), (74, 0.5), (78, 0.5)],
    [(79, 1), (78, 0.5), (76, 0.5), (74, 1), (76, 1)],
    [(79, 0.5), (81, 0.5), (83, 1), (81, 0.5), (79, 0.5), (78, 1)],
    [(78, 1), (74, 1), (69, 1), (74, 1)],
    [(75, 2), (71, 1), (None, 1)],
    [(None, 0.5), (71, 0.5), (76, 0.5), (79, 0.5), (83, 1), (81, 1)],
    [(79, 1), (78, 1), (76, 1), (74, 1)],
    [(72, 0.5), (76, 0.5), (79, 0.5), (84, 0.5), (83, 1), (79, 1)],
    [(81, 1.5), (79, 0.5), (78, 2)],
    [(76, 1), (79, 1), (83, 1), (88, 1)],
    [(86, 1), (83, 1), (79, 1), (83, 1)],
    [(81, 1), (78, 1), (74, 1), (78, 1)],
    [(75, 1), (78, 1), (83, 2)],
]

# ---------- "Tinta hirviendo" (Romi furiosa, final 2): Re menor, 172 bpm ----------
PROG_FURIOSA = [(38, True), (38, True), (34, False), (36, False),
                (38, True), (41, False), (33, True), (37, False)] * 2
MEL_FURIOSA = [
    [(74, 0.5), (74, 0.5), (77, 0.5), (74, 0.5), (81, 1), (80, 1)],
    [(81, 0.5), (79, 0.5), (77, 0.5), (76, 0.5), (74, 2)],
    [(70, 0.5), (74, 0.5), (77, 0.5), (82, 0.5), (81, 1), (77, 1)],
    [(79, 1), (76, 1), (72, 1), (73, 1)],
    [(74, 0.5), (77, 0.5), (81, 0.5), (86, 0.5), (84, 1), (81, 1)],
    [(84, 0.5), (82, 0.5), (81, 0.5), (79, 0.5), (77, 1), (72, 1)],
    [(76, 1), (77, 0.5), (76, 0.5), (72, 1), (69, 1)],
    [(73, 1), (76, 1), (79, 1), (82, 1)],
    [(86, 1.5), (84, 0.5), (82, 1), (81, 1)],
    [(79, 0.5), (81, 0.5), (82, 0.5), (84, 0.5), (86, 2)],
    [(82, 1), (81, 1), (77, 1), (74, 1)],
    [(76, 0.5), (77, 0.5), (79, 0.5), (81, 0.5), (84, 2)],
    [(86, 0.5), (86, 0.5), (84, 0.5), (86, 0.5), (89, 1), (86, 1)],
    [(84, 1), (81, 1), (77, 1), (81, 1)],
    [(81, 0.5), (79, 0.5), (76, 0.5), (73, 0.5), (69, 2)],
    [(73, 1), (76, 1), (79, 0.5), (82, 0.5), (85, 1)],
]

componer("combate_romi_original", 148, PROG_ROMI, MEL_ROMI, 11, furiosa=False)
componer("combate_romi_furiosa_original", 172, PROG_FURIOSA, MEL_FURIOSA, 12, furiosa=True)
