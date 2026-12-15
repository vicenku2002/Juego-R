// Lleva la cuenta de quién impide que el jugador se mueva (diálogo, cutscene, menú...).
// Mientras haya al menos un motivo activo, el jugador queda quieto.
export class Bloqueos {
  constructor() {
    this.motivos = new Map();
  }

  bloquear(motivo) {
    this.motivos.set(motivo, (this.motivos.get(motivo) || 0) + 1);
  }

  desbloquear(motivo) {
    const n = (this.motivos.get(motivo) || 0) - 1;
    if (n <= 0) this.motivos.delete(motivo);
    else this.motivos.set(motivo, n);
  }

  activo(motivo) {
    return motivo ? this.motivos.has(motivo) : this.motivos.size > 0;
  }
}
