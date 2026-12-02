// La universidad está en Lima: "hoy" se calcula con esa zona horaria.
// Devuelve la fecha de hoy a medianoche UTC, para comparar con columnas @db.Date.
export function hoy() {
  const iso = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" }); // YYYY-MM-DD
  return new Date(`${iso}T00:00:00Z`);
}

export function diasHasta(fecha) {
  return Math.round((new Date(fecha).getTime() - hoy().getTime()) / 86_400_000);
}

export const esVigente = (c) => c.estado === "PUBLICADA" && new Date(c.fechaCierre) >= hoy();
