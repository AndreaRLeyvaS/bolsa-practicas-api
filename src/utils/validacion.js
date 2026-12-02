// Ayudas comunes para los validadores de todas las historias.
// Cada validador junta los errores en un objeto { campo: mensaje } y, si hay
// alguno, lanza 400 con ellos para que el front marque cada campo.
import { badRequest } from "./HttpError.js";

export const texto = (v) => (typeof v === "string" ? v.trim() : "");
export const textoOpcional = (v) => {
  const t = texto(v);
  return t === "" ? null : t;
};

export function lanzarSiHayErrores(errores) {
  if (Object.keys(errores).length > 0) {
    throw badRequest("Revisa los campos marcados.", errores);
  }
}

export function largo(valor, min, max, campo, errores, mensaje) {
  if (valor.length < min || valor.length > max) {
    errores[campo] = mensaje ?? `Debe tener entre ${min} y ${max} caracteres.`;
  }
}

export function entero(valor, min, max, campo, errores, mensaje) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < min || n > max) {
    errores[campo] = mensaje ?? `Ingresa un número entre ${min} y ${max}.`;
    return null;
  }
  return n;
}

export function url(valor, campo, errores) {
  if (valor === null) return null;
  try {
    const u = new URL(valor);
    if (!["http:", "https:"].includes(u.protocol)) throw new Error();
    return valor;
  } catch {
    errores[campo] = "Ingresa un enlace válido que empiece con https://";
    return null;
  }
}

// Fecha "YYYY-MM-DD" → Date a medianoche UTC (columnas @db.Date)
export function fecha(valor, campo, errores, { opcional = false } = {}) {
  const t = texto(valor);
  if (!t) {
    if (!opcional) errores[campo] = "Ingresa una fecha.";
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(`${t}T00:00:00Z`))) {
    errores[campo] = "Ingresa una fecha válida.";
    return null;
  }
  return new Date(`${t}T00:00:00Z`);
}

export function lista(valor) {
  if (Array.isArray(valor)) return valor.map(texto).filter(Boolean);
  if (typeof valor === "string") return valor.split(",").map((v) => v.trim()).filter(Boolean);
  return [];
}

export function idParam(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw badRequest("El identificador no es válido.");
  return n;
}
