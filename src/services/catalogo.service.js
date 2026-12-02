// HU-4 · Catálogo público de convocatorias vigentes y lista de guardadas.
import { convocatoriaRepository, whereVigente } from "../repositories/convocatoria.repository.js";
import { guardadaRepository } from "../repositories/guardada.repository.js";
import { estudianteRepository } from "../repositories/estudiante.repository.js";
import { postulacionRepository } from "../repositories/postulacion.repository.js";
import { aConvocatoria } from "./empresa.service.js";
import { notFound, badRequest } from "../utils/HttpError.js";
import { CARRERAS } from "../utils/catalogos.js";

const ORDEN = {
  recientes: [{ publicadaEn: "desc" }, { id: "desc" }],
  cierre: [{ fechaCierre: "asc" }, { id: "asc" }],
  subvencion: [{ subvencion: "desc" }, { id: "asc" }],
};

function armarWhere(f) {
  return {
    ...whereVigente(),
    ...(f.carreras.length ? { carreras: { hasSome: f.carreras } } : {}),
    ...(f.modalidades.length ? { modalidad: { in: f.modalidades } } : {}),
    ...(f.jornadas.length ? { jornada: { in: f.jornadas } } : {}),
    ...(f.distritos.length ? { distrito: { in: f.distritos } } : {}),
    ...(f.subvencionMin ? { subvencion: { gte: f.subvencionMin } } : {}),
    ...(f.q
      ? {
          OR: [
            { puesto: { contains: f.q, mode: "insensitive" } },
            { descripcion: { contains: f.q, mode: "insensitive" } },
            { empresa: { razonSocial: { contains: f.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
}

// Si es un estudiante, marca cuáles guardó y a cuáles ya postuló
async function marcarParaEstudiante(usuario, items) {
  if (usuario?.rol !== "ESTUDIANTE" || items.length === 0) return items;
  const est = await estudianteRepository.findByUsuarioId(usuario.id);
  if (!est) return items;
  const ids = items.map((c) => c.id);
  const [guardadas, postulaciones] = await Promise.all([
    guardadaRepository.idsGuardados(est.id, ids),
    postulacionRepository.deEstudianteEn(est.id, ids),
  ]);
  const setGuardadas = new Set(guardadas.map((g) => g.convocatoriaId));
  const mapaPost = new Map(postulaciones.map((p) => [p.convocatoriaId, p]));
  return items.map((c) => ({
    ...c,
    guardada: setGuardadas.has(c.id),
    postulacion: mapaPost.get(c.id) ? { id: mapaPost.get(c.id).id, estado: mapaPost.get(c.id).estado } : null,
  }));
}

export async function buscar(filtros, usuario) {
  const [filas, total] = await convocatoriaRepository.buscar({
    where: armarWhere(filtros),
    orderBy: ORDEN[filtros.orden],
    skip: (filtros.pagina - 1) * filtros.porPagina,
    take: filtros.porPagina,
  });

  // Conteo por carrera entre todas las vigentes (para los checkboxes del filtro)
  const conCarreras = await convocatoriaRepository.carrerasDeVigentes();
  const conteo = {};
  for (const { carreras } of conCarreras) for (const k of carreras) conteo[k] = (conteo[k] ?? 0) + 1;
  const distritos = await convocatoriaRepository.distritosDeVigentes();

  return {
    items: await marcarParaEstudiante(usuario, filas.map(aConvocatoria)),
    total,
    pagina: filtros.pagina,
    porPagina: filtros.porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / filtros.porPagina)),
    facetas: {
      carreras: Object.entries(CARRERAS)
        .map(([valor, etiqueta]) => ({ valor, etiqueta, total: conteo[valor] ?? 0 }))
        .sort((a, b) => b.total - a.total),
      distritos: distritos.map((d) => d.distrito).sort(),
    },
  };
}

// Detalle: publicada (vigente o ya vencida) o cerrada. Los borradores no se muestran.
export async function detalle(id, usuario) {
  const c = await convocatoriaRepository.findOne(
    { id, estado: { in: ["PUBLICADA", "CERRADA"] } },
    { include: { empresa: { select: { id: true, razonSocial: true, sector: true, tamano: true, distrito: true, descripcion: true, logoUrl: true, sitioWeb: true } } } },
  );
  if (!c) throw notFound("La convocatoria no existe o ya no está disponible.");
  const [marcada] = await marcarParaEstudiante(usuario, [aConvocatoria(c)]);
  return marcada;
}

// Números para la página de inicio
export async function resumen() {
  const vigentes = await convocatoriaRepository.findAll({ where: whereVigente(), select: { empresaId: true, carreras: true } });
  return {
    convocatoriasVigentes: vigentes.length,
    empresasPublicando: new Set(vigentes.map((v) => v.empresaId)).size,
    carreras: new Set(vigentes.flatMap((v) => v.carreras)).size,
  };
}

// ── Guardadas ──
async function estudianteDe(usuarioId) {
  const e = await estudianteRepository.findByUsuarioId(usuarioId);
  if (!e) throw notFound("No se encontró el perfil del estudiante.");
  return e;
}

export async function listarGuardadas(usuarioId) {
  const e = await estudianteDe(usuarioId);
  const filas = await guardadaRepository.listarDeEstudiante(e.id);
  const items = filas.map((g) => ({ ...aConvocatoria(g.convocatoria), guardadaEn: g.creadoEn }));
  return marcarParaEstudiante({ id: usuarioId, rol: "ESTUDIANTE" }, items);
}

export async function guardar(usuarioId, convocatoriaId) {
  const e = await estudianteDe(usuarioId);
  const c = await convocatoriaRepository.findById(convocatoriaId);
  if (!c || c.estado === "BORRADOR") throw notFound("Convocatoria no encontrada.");
  if (c.estado !== "PUBLICADA") throw badRequest("Solo puedes guardar convocatorias publicadas.");
  await guardadaRepository.guardar(e.id, convocatoriaId);
}

export async function quitar(usuarioId, convocatoriaId) {
  const e = await estudianteDe(usuarioId);
  await guardadaRepository.quitar(e.id, convocatoriaId);
}
