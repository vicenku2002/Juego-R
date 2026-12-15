# Genera los efectos de sonido de 8 bits del juego en assets/sonidos/*.wav
# Uso (desde la carpeta "Juego R"):  python herramientas/generar_sonidos.py
# Solo usa la librería estándar de Python. Puedes sustituir cualquier .wav por uno tuyo con el mismo nombre.
import math, os, random, struct, wave

FRECUENCIA = 22050
CARPETA = os.path.join(os.path.dirname(__file__), "..", "assets", "sonidos")
random.seed(7)

def onda(tipo, f, t):
    fase = (f * t) % 1.0
    if tipo == "cuadrada": return 1.0 if fase < 0.5 else -1.0
    if tipo == "pulso": return 1.0 if fase < 0.25 else -1.0
    if tipo == "triangulo": return 4 * abs(fase - 0.5) - 1
    if tipo == "sierra": return 2 * fase - 1
    if tipo == "ruido": return random.uniform(-1, 1)
    return math.sin(2 * math.pi * fase)

def nota(tipo, f0, f1, dur, vol=0.5, ataque=0.005, caida=None):
    """Una nota que va de f0 a f1 Hz con envolvente simple."""
    n = int(dur * FRECUENCIA)
    caida = dur if caida is None else caida
    out, fase = [], 0.0
    ruido_val, ruido_cont = 0.0, 0
    for i in range(n):
        t = i / FRECUENCIA
        f = f0 + (f1 - f0) * (i / max(1, n - 1))
        fase += f / FRECUENCIA
        if tipo == "ruido":
            # ruido "8 bits": cambia de valor a ritmo de la frecuencia
            ruido_cont += 1
            if ruido_cont >= max(1, int(FRECUENCIA / max(f, 1))):
                ruido_cont, ruido_val = 0, random.uniform(-1, 1)
            v = ruido_val
        else:
            v = onda(tipo, 1, fase)
        env = min(1.0, t / ataque) if ataque > 0 else 1.0
        env *= max(0.0, 1 - t / caida)
        out.append(v * env * vol)
    return out

def silencio(dur): return [0.0] * int(dur * FRECUENCIA)

def mezclar(*pistas):
    n = max(len(p) for p in pistas)
    return [sum(p[i] for p in pistas if i < len(p)) for i in range(n)]

def seguido(*trozos):
    r = []
    for t in trozos: r += t
    return r

def guardar(nombre, muestras):
    os.makedirs(CARPETA, exist_ok=True)
    ruta = os.path.join(CARPETA, nombre + ".wav")
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1); w.setsampwidth(1); w.setframerate(FRECUENCIA)   # 8 bits de verdad
        w.writeframes(bytes(int(max(0, min(255, 128 + 127 * max(-1, min(1, m))))) for m in muestras))
    print("ok", ruta)

def arpegio(frecs, dur_nota, tipo="cuadrada", vol=0.35):
    return seguido(*[nota(tipo, f, f, dur_nota, vol, caida=dur_nota * 1.3) for f in frecs])

# ---------- Interfaz ----------
guardar("texto",          nota("cuadrada", 520, 520, 0.035, 0.25))
guardar("bocadillo",      nota("pulso", 880, 880, 0.03, 0.2))
guardar("menu_mover",     nota("cuadrada", 880, 880, 0.045, 0.3))
guardar("menu_confirmar", seguido(nota("cuadrada", 660, 660, 0.05, 0.3), nota("cuadrada", 990, 990, 0.08, 0.3)))
guardar("menu_cancelar",  seguido(nota("cuadrada", 440, 440, 0.05, 0.3), nota("cuadrada", 330, 330, 0.08, 0.3)))
guardar("objeto",         arpegio([523, 659, 784, 1047, 1319], 0.07))
guardar("mision",         seguido(arpegio([392, 523, 659], 0.08), nota("cuadrada", 784, 784, 0.25, 0.35)))
guardar("mensaje_recibido", seguido(nota("triangulo", 1319, 1319, 0.06, 0.45), nota("triangulo", 1760, 1760, 0.1, 0.45)))
guardar("mensaje_enviado",  nota("triangulo", 1047, 1568, 0.08, 0.4))
guardar("vibrar_movil",   seguido(*[seguido(nota("sierra", 110, 110, 0.12, 0.4), silencio(0.06)) for _ in range(2)]))

# ---------- Mundo ----------
guardar("paso",           nota("ruido", 1800, 1200, 0.045, 0.22, caida=0.045))
guardar("puerta_abrir",   mezclar(nota("sierra", 180, 120, 0.35, 0.25), nota("ruido", 900, 400, 0.12, 0.2)))
guardar("puerta_cerrar",  mezclar(nota("ruido", 600, 200, 0.22, 0.5), nota("cuadrada", 90, 60, 0.2, 0.35)))
guardar("llamar_puerta",  seguido(*[seguido(mezclar(nota("ruido", 500, 300, 0.06, 0.5), nota("triangulo", 120, 90, 0.06, 0.5)), silencio(0.12)) for _ in range(3)]))
guardar("teclas",         seguido(*[seguido(nota("ruido", 3000, 3000, 0.02, 0.25), silencio(random.uniform(0.03, 0.08))) for _ in range(6)]))
guardar("golpe_puerta",   mezclar(nota("ruido", 400, 100, 0.3, 0.6), nota("cuadrada", 70, 40, 0.3, 0.5)))

# ---------- Combate ----------
guardar("ataque",         mezclar(nota("ruido", 4000, 800, 0.18, 0.4), nota("sierra", 1200, 300, 0.15, 0.2)))
guardar("golpe_enemigo",  mezclar(nota("ruido", 800, 200, 0.15, 0.5), nota("cuadrada", 150, 80, 0.15, 0.4)))
guardar("golpe_recibido", mezclar(nota("ruido", 1200, 300, 0.2, 0.4), nota("cuadrada", 400, 120, 0.25, 0.4)))
guardar("fallo",          nota("triangulo", 300, 200, 0.15, 0.3))
guardar("curar",          arpegio([523, 659, 784, 1047, 784, 1047], 0.06, "triangulo", 0.45))
guardar("piedad",         mezclar(arpegio([1047, 1319, 1568], 0.06, "pulso", 0.2), nota("triangulo", 784, 1568, 0.2, 0.2)))
guardar("defender",       nota("cuadrada", 220, 330, 0.15, 0.3))
guardar("cadenas",        seguido(*[seguido(nota("pulso", random.choice([2200, 2600, 3000]), 1800, 0.04, 0.3), silencio(0.025)) for _ in range(6)]))
guardar("cadenas_romper", mezclar(nota("ruido", 5000, 1500, 0.3, 0.45), arpegio([1568, 2093, 2637], 0.05, "pulso", 0.25)))
guardar("mordisco",       seguido(mezclar(nota("ruido", 300, 100, 0.12, 0.6), nota("cuadrada", 120, 60, 0.12, 0.5)), silencio(0.05),
                                  mezclar(nota("ruido", 300, 100, 0.15, 0.6), nota("cuadrada", 100, 40, 0.15, 0.5))))
guardar("aviso",          seguido(nota("cuadrada", 1200, 1200, 0.05, 0.25), silencio(0.04), nota("cuadrada", 1200, 1200, 0.05, 0.25)))
guardar("derrota",        seguido(arpegio([523, 494, 466, 440], 0.12, "cuadrada", 0.3), nota("triangulo", 330, 110, 0.6, 0.35)))
guardar("victoria",       seguido(arpegio([523, 523, 523, 659, 784], 0.09), nota("cuadrada", 1047, 1047, 0.4, 0.35)))
guardar("corazon_romper", mezclar(nota("ruido", 2000, 300, 0.4, 0.45), nota("cuadrada", 600, 100, 0.4, 0.3)))
