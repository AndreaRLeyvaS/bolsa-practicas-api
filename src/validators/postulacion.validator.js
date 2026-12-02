// HU-5 · Validaciones de postulaciones.
import { ESTADOS_POSTULACION } from "../utils/catalogos.js";
import { texto, textoOpcional, lanzarSiHayErrores, largo, idParam } from "../utils/validacion.js";
import { badRequest } from "../utils/HttpError.js";

// Estados que puede asignar la empresa
const ESTADOS_EMPRESA = ["RECIBIDA", "EN_REVISION", "ACEPTADA", "DESCARTADA"];

export function validarPostular(body = {}) {
  const errores = {};
  const convocatoriaId = Number(body.convocatoriaId);
  if (!Number.isInteger(convocatoriaId) || convocatoriaId <= 0) errores.convocatoriaId = "Convocatoria no válida.";
  const mensaje = textoOpcional(body.mensaje);
  if (mensaje) largo(mensaje, 0, 500, "mensaje", errores, "El mensaje puede tener hasta 500 caracteres.");
  lanzarSiHayErrores(errores);
  return { convocatoriaId, mensaje };
}

export function validarFiltroEstado(query = {}) {
  const estado = texto(query.estado);
  return estado in ESTADOS_POSTULACION ? estado : undefined;
}

export function validarFiltrosBandeja(query = {}) {
  return {
    estado: validarFiltroEstado(query),
    q: texto(query.q).slice(0, 60) || undefined,
    orden: ["recientes", "antiguas", "ciclo", "nombre"].includes(query.orden) ? query.orden : "recientes",
  };
}

export function validarCambioEstado(body = {}) {
  const estado = texto(body.estado);
  if (!ESTADOS_EMPRESA.includes(estado)) {
    throw badRequest("Revisa los campos marcados.", { estado: "Selecciona un estado válido." });
  }
  const comentario = textoOpcional(body.comentario);
  if (comentario && comentario.length > 300) {
    throw badRequest("Revisa los campos marcados.", { comentario: "Máximo 300 caracteres." });
  }
  return { estado, comentario };
}

export function validarLote(body = {}) {
  const { estado, comentario } = validarCambioEstado(body);
  const ids = Array.isArray(body.ids) ? [...new Set(body.ids.map(idParam))] : [];
  if (ids.length === 0) throw badRequest("Selecciona al menos una postulación.");
  if (ids.length > 100) throw badRequest("Máximo 100 postulaciones por vez.");
  return { ids, estado, comentario };
}

export function validarNota(body = {}) {
  const errores = {};
  const t = texto(body.texto);
  largo(t, 3, 600, "texto", errores, "La nota debe tener entre 3 y 600 caracteres.");
  lanzarSiHayErrores(errores);
  return t;
}
