// HU-5 · Reglas de postulaciones: postular, seguir, retirar y gestionar la bandeja.
import { postulacionRepository } from "../repositories/postulacion.repository.js";
import { convocatoriaRepository } from "../repositories/convocatoria.repository.js";
import { estudianteRepository } from "../repositories/estudiante.repository.js";
import { empresaRepository } from "../repositories/empresa.repository.js";
import { aPerfil } from "./estudiante.service.js";
import { aConvocatoria } from "./empresa.service.js";
import { notFound, forbidden, conflict, badRequest } from "../utils/HttpError.js";
import { CARRERAS, ESTADOS_POSTULACION } from "../utils/catalogos.js";
import { esVigente } from "../utils/fechas.js";

const RETIRABLES = ["RECIBIDA", "EN_REVISION"];

async function estudianteDe(usuarioId) {
  const e = await estudianteRepository.findByUsuarioId(usuarioId);
  if (!e) throw notFound("No se encontró el perfil del estudiante.");
  return e;
}

async function empresaDe(usuarioId) {
  const e = await empresaRepository.findByUsuarioId(usuarioId);
  if (!e) throw notFound("No se encontró el perfil de la empresa.");
  return e;
}

const conteoAObjeto = (filas) => {
  const r = Object.fromEntries(Object.keys(ESTADOS_POSTULACION).map((k) => [k, 0]));
  for (const f of filas) r[f.estado] = f._count._all;
  return r;
};

function aPostulacion(p) {
  return {
    ...p,
    estadoNombre: ESTADOS_POSTULACION[p.estado],
    convocatoria: p.convocatoria ? aConvocatoria(p.convocatoria) : undefined,
  };
}

// Avisos (no bloquean) si el perfil no calza con lo que pide la convocatoria
function advertencias(est, conv) {
  const avisos = [];
  if (!conv.carreras.includes(est.carrera)) avisos.push("Tu carrera no está entre las carreras a las que se dirige esta convocatoria.");
  if (est.ciclo < conv.cicloMinimo) avisos.push(`La convocatoria pide ciclo ${conv.cicloMinimo} o superior; estás en ciclo ${est.ciclo}.`);
  return avisos;
}

// ── Estudiante ──

// Resumen previo: el perfil que se enviará + la convocatoria
export async function previa(usuarioId, convocatoriaId) {
  const est = await estudianteDe(usuarioId);
  const conv = await convocatoriaRepository.findConEmpresa(convocatoriaId);
  if (!conv || conv.estado === "BORRADOR") throw notFound("Convocatoria no encontrada.");
  const perfil = aPerfil(await estudianteRepository.findPerfil({ id: est.id }));
  const existente = await postulacionRepository.findExistente(est.id, convocatoriaId);
  return {
    convocatoria: aConvocatoria(conv),
    perfil,
    advertencias: advertencias(est, conv),
    postulacionExistente: existente ? { id: existente.id, estado: existente.estado } : null,
  };
}

export async function postular(usuarioId, { convocatoriaId, mensaje }) {
  const est = await estudianteDe(usuarioId);
  const conv = await convocatoriaRepository.findById(convocatoriaId);
  if (!conv || conv.estado === "BORRADOR") throw notFound("Convocatoria no encontrada.");
  if (!esVigente(conv)) throw badRequest("Esta convocatoria ya no recibe postulaciones.");
  if (await postulacionRepository.findExistente(est.id, convocatoriaId)) {
    throw conflict("Ya postulaste a esta convocatoria.");
  }
  return aPostulacion(await postulacionRepository.crear({ estudianteId: est.id, convocatoriaId, mensaje }));
}

export async function misPostulaciones(usuarioId, estado) {
  const est = await estudianteDe(usuarioId);
  const [lista, conteo] = await Promise.all([
    postulacionRepository.listarDeEstudiante(est.id, estado),
    postulacionRepository.contarDeEstudiantePorEstado(est.id),
  ]);
  return { items: lista.map(aPostulacion), conteo: conteoAObjeto(conteo) };
}

export async function retirar(usuarioId, id) {
  const est = await estudianteDe(usuarioId);
  const p = await postulacionRepository.findById(id);
  if (!p || p.estudianteId !== est.id) throw notFound("Postulación no encontrada.");
  if (!RETIRABLES.includes(p.estado)) {
    throw conflict(`No puedes retirar una postulación ${ESTADOS_POSTULACION[p.estado].toLowerCase()}.`);
  }
  await postulacionRepository.cambiarEstados([{ id, anterior: p.estado }], "RETIRADA", "Retirada por el estudiante");
  return detalle(id, { id: usuarioId, rol: "ESTUDIANTE" });
}

// ── Detalle (lo ven el estudiante dueño y la empresa de la convocatoria) ──
export async function detalle(id, usuario) {
  const p = await postulacionRepository.findDetalle(id);
  if (!p) throw notFound("Postulación no encontrada.");

  if (usuario.rol === "ESTUDIANTE") {
    const est = await estudianteDe(usuario.id);
    if (p.estudianteId !== est.id) throw notFound("Postulación no encontrada.");
    const { notas: _notas, estudiante: _e, ...resto } = p; // las notas internas nunca van al estudiante
    return { ...aPostulacion(resto), puedeRetirar: RETIRABLES.includes(p.estado) };
  }

  if (usuario.rol === "EMPRESA") {
    const emp = await empresaDe(usuario.id);
    if (p.convocatoria.empresaId !== emp.id) throw forbidden("Esta postulación no es de tu empresa.");
    return { ...aPostulacion(p), estudiante: aPerfil(p.estudiante) };
  }
  throw forbidden("No tienes permiso para ver esta postulación.");
}

// ── Empresa ──
async function convocatoriaDeEmpresa(usuarioId, convocatoriaId) {
  const emp = await empresaDe(usuarioId);
  const conv = await convocatoriaRepository.findConEmpresa(convocatoriaId);
  if (!conv) throw notFound("Convocatoria no encontrada.");
  if (conv.empresaId !== emp.id) throw forbidden("Esta convocatoria no es de tu empresa.");
  return { emp, conv };
}

export async function bandeja(usuarioId, convocatoriaId, filtros) {
  const { conv } = await convocatoriaDeEmpresa(usuarioId, convocatoriaId);
  const [filas, conteo] = await Promise.all([
    postulacionRepository.bandeja(convocatoriaId, filtros),
    postulacionRepository.contarPorEstado(convocatoriaId),
  ]);
  return {
    convocatoria: aConvocatoria(conv),
    conteo: conteoAObjeto(conteo),
    items: filas.map((p) => ({
      id: p.id,
      estado: p.estado,
      estadoNombre: ESTADOS_POSTULACION[p.estado],
      mensaje: p.mensaje,
      creadoEn: p.creadoEn,
      actualizadoEn: p.actualizadoEn,
      totalNotas: p._count.notas,
      estudiante: {
        ...p.estudiante,
        nombre: `${p.estudiante.nombres} ${p.estudiante.apellidos}`,
        carreraNombre: CARRERAS[p.estudiante.carrera] ?? p.estudiante.carrera,
        // Habilidades que coinciden con las que pide la convocatoria
        coincidencias: p.estudiante.habilidades
          .map((h) => h.nombre)
          .filter((n) => conv.habilidades.some((r) => r.toLowerCase() === n.toLowerCase())),
      },
    })),
  };
}

export async function cambiarEstado(usuarioId, ids, { estado, comentario }) {
  const emp = await empresaDe(usuarioId);
  const filas = await postulacionRepository.findVarias(ids);
  if (filas.length !== ids.length) throw notFound("Alguna postulación no existe.");
  if (filas.some((p) => p.convocatoria.empresaId !== emp.id)) throw forbidden("Alguna postulación no es de tu empresa.");

  // Las retiradas y las que ya tienen ese estado se omiten
  const cambios = filas.filter((p) => p.estado !== "RETIRADA" && p.estado !== estado).map((p) => ({ id: p.id, anterior: p.estado }));
  if (cambios.length) await postulacionRepository.cambiarEstados(cambios, estado, comentario);
  return { actualizadas: cambios.length, omitidas: ids.length - cambios.length };
}

export async function agregarNota(usuarioId, postulacionId, texto) {
  const emp = await empresaDe(usuarioId);
  const p = await postulacionRepository.findDetalle(postulacionId);
  if (!p) throw notFound("Postulación no encontrada.");
  if (p.convocatoria.empresaId !== emp.id) throw forbidden("Esta postulación no es de tu empresa.");
  return postulacionRepository.crearNota(postulacionId, emp.id, texto);
}
