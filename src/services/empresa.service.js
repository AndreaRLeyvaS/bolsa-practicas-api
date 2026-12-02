// HU-3 · Reglas del perfil de empresa y del ciclo de vida de las convocatorias.
import { empresaRepository } from "../repositories/empresa.repository.js";
import { convocatoriaRepository } from "../repositories/convocatoria.repository.js";
import { notFound, forbidden, conflict, badRequest } from "../utils/HttpError.js";
import { CARRERAS, MODALIDADES, JORNADAS } from "../utils/catalogos.js";
import { esVigente, diasHasta, hoy } from "../utils/fechas.js";

// ── Formato común de una convocatoria para el front ──
export function aConvocatoria(c) {
  return {
    ...c,
    funciones: c.funciones ? c.funciones.split("\n").filter(Boolean) : [],
    carrerasNombres: c.carreras.map((k) => CARRERAS[k] ?? k),
    modalidadNombre: MODALIDADES[c.modalidad],
    jornadaNombre: JORNADAS[c.jornada],
    vigente: esVigente(c),
    diasParaCierre: diasHasta(c.fechaCierre),
    totalPostulaciones: c._count?.postulaciones,
    _count: undefined,
  };
}

function aEmpresa(e) {
  return {
    id: e.id,
    razonSocial: e.razonSocial,
    ruc: e.ruc,
    sector: e.sector,
    tamano: e.tamano,
    telefono: e.telefono,
    correo: e.usuario?.correo,
    distrito: e.distrito,
    descripcion: e.descripcion,
    sitioWeb: e.sitioWeb,
    logoUrl: e.logoUrl,
  };
}

async function empresaDe(usuarioId) {
  const e = await empresaRepository.findByUsuarioId(usuarioId);
  if (!e) throw notFound("No se encontró el perfil de la empresa.");
  return e;
}

// La convocatoria debe existir y ser de la empresa que hace el pedido
async function convocatoriaPropia(usuarioId, id) {
  const empresa = await empresaDe(usuarioId);
  const c = await convocatoriaRepository.findConEmpresa(id);
  if (!c) throw notFound("Convocatoria no encontrada.");
  if (c.empresaId !== empresa.id) throw forbidden("Esta convocatoria no es de tu empresa.");
  return { empresa, c };
}

// ── Perfil ──
export async function obtenerMiEmpresa(usuarioId) {
  const e = await empresaDe(usuarioId);
  const porEstado = await convocatoriaRepository.contarPorEstado(e.id);
  const resumen = { BORRADOR: 0, PUBLICADA: 0, CERRADA: 0 };
  for (const fila of porEstado) resumen[fila.estado] = fila._count._all;
  return { ...aEmpresa(e), resumenConvocatorias: resumen };
}

export async function actualizarMiEmpresa(usuarioId, datos) {
  const e = await empresaDe(usuarioId);
  return aEmpresa(await empresaRepository.actualizar(e.id, datos));
}

// Ficha pública: cualquiera puede verla (visitante incluido)
export async function obtenerFichaPublica(id) {
  const e = await empresaRepository.findConUsuario(id);
  if (!e || e.usuario.bloqueado) throw notFound("Empresa no encontrada.");
  const vigentes = await convocatoriaRepository.vigentesDeEmpresa(id);
  const { telefono, ruc, ...publico } = aEmpresa(e);
  return { ...publico, convocatorias: vigentes.map(aConvocatoria) };
}

// ── Convocatorias ──
export async function listarMisConvocatorias(usuarioId, filtros) {
  const e = await empresaDe(usuarioId);
  const lista = await convocatoriaRepository.listarDeEmpresa(e.id, filtros);
  return lista.map(aConvocatoria);
}

export async function obtenerMiConvocatoria(usuarioId, id) {
  const { c } = await convocatoriaPropia(usuarioId, id);
  return aConvocatoria(c);
}

export async function crearConvocatoria(usuarioId, datos, { publicar = false } = {}) {
  const e = await empresaDe(usuarioId);
  const nueva = await convocatoriaRepository.create({
    ...datos,
    empresaId: e.id,
    estado: publicar ? "PUBLICADA" : "BORRADOR",
    publicadaEn: publicar ? new Date() : null,
  });
  return aConvocatoria(nueva);
}

export async function actualizarConvocatoria(usuarioId, id, datos) {
  const { c } = await convocatoriaPropia(usuarioId, id);
  if (c.estado === "CERRADA") throw conflict("Una convocatoria cerrada ya no se puede editar.");
  return aConvocatoria(await convocatoriaRepository.update(id, datos));
}

export async function eliminarConvocatoria(usuarioId, id) {
  const { c } = await convocatoriaPropia(usuarioId, id);
  if (c.estado !== "BORRADOR") {
    throw conflict("Solo se pueden eliminar borradores. Una convocatoria publicada se cierra.");
  }
  await convocatoriaRepository.remove(id);
}

// Transiciones permitidas del ciclo de vida
const TRANSICIONES = {
  BORRADOR: ["PUBLICADA"],
  PUBLICADA: ["CERRADA"],
  CERRADA: [],
};

export async function cambiarEstado(usuarioId, id, nuevo) {
  const { c } = await convocatoriaPropia(usuarioId, id);
  if (!TRANSICIONES[c.estado].includes(nuevo)) {
    throw conflict(`No se puede pasar de ${c.estado.toLowerCase()} a ${nuevo.toLowerCase()}.`);
  }
  if (nuevo === "PUBLICADA" && c.fechaCierre < hoy()) {
    throw badRequest("La fecha de cierre ya pasó. Edítala antes de publicar.", {
      fechaCierre: "La fecha de cierre ya pasó.",
    });
  }
  const datos = { estado: nuevo, ...(nuevo === "PUBLICADA" ? { publicadaEn: new Date() } : {}) };
  return aConvocatoria(await convocatoriaRepository.update(id, datos));
}

export async function duplicarConvocatoria(usuarioId, id) {
  const { c } = await convocatoriaPropia(usuarioId, id);
  const {
    id: _id, estado: _e, publicadaEn: _p, creadoEn: _c, actualizadoEn: _a, empresa: _emp, ...campos
  } = c;
  // Si la fecha de cierre ya pasó, la copia cierra en 30 días
  const fechaCierre = c.fechaCierre < hoy() ? new Date(hoy().getTime() + 30 * 86_400_000) : c.fechaCierre;
  const copia = await convocatoriaRepository.create({
    ...campos,
    puesto: `${c.puesto} (copia)`.slice(0, 100),
    fechaCierre,
    estado: "BORRADOR",
  });
  return aConvocatoria(copia);
}
