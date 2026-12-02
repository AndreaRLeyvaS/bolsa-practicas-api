// HU-5 · Acceso a datos de postulaciones, su historial y las notas internas.
import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";
import { EMPRESA_RESUMEN } from "./convocatoria.repository.js";

const CONVOCATORIA_RESUMEN = {
  select: {
    id: true, puesto: true, empresaId: true, estado: true, fechaCierre: true, modalidad: true,
    jornada: true, distrito: true, subvencion: true, carreras: true, cicloMinimo: true, empresa: EMPRESA_RESUMEN,
  },
};

const ORDEN_BANDEJA = {
  recientes: [{ creadoEn: "desc" }],
  antiguas: [{ creadoEn: "asc" }],
  ciclo: [{ estudiante: { ciclo: "desc" } }, { creadoEn: "desc" }],
  nombre: [{ estudiante: { apellidos: "asc" } }, { estudiante: { nombres: "asc" } }],
};

class PostulacionRepository extends RepositoryBase {
  constructor() {
    super(prisma.postulacion);
  }

  deEstudianteEn(estudianteId, convocatoriaIds) {
    return this.modelo.findMany({
      where: { estudianteId, convocatoriaId: { in: convocatoriaIds } },
      select: { id: true, convocatoriaId: true, estado: true },
    });
  }

  findExistente(estudianteId, convocatoriaId) {
    return this.modelo.findUnique({ where: { estudianteId_convocatoriaId: { estudianteId, convocatoriaId } } });
  }

  // La postulación nace con su primer registro de historial
  crear({ estudianteId, convocatoriaId, mensaje }) {
    return this.modelo.create({
      data: {
        estudianteId,
        convocatoriaId,
        mensaje,
        historial: { create: { estadoAnterior: null, estadoNuevo: "RECIBIDA", comentario: "Postulación enviada" } },
      },
      include: { convocatoria: CONVOCATORIA_RESUMEN },
    });
  }

  listarDeEstudiante(estudianteId, estado) {
    return this.modelo.findMany({
      where: { estudianteId, ...(estado ? { estado } : {}) },
      include: { convocatoria: CONVOCATORIA_RESUMEN },
      orderBy: { actualizadoEn: "desc" },
    });
  }

  contarDeEstudiantePorEstado(estudianteId) {
    return this.modelo.groupBy({ by: ["estado"], where: { estudianteId }, _count: { _all: true } });
  }

  findDetalle(id) {
    return this.modelo.findUnique({
      where: { id },
      include: {
        convocatoria: CONVOCATORIA_RESUMEN,
        historial: { orderBy: { creadoEn: "asc" } },
        notas: { orderBy: { creadoEn: "desc" } },
        estudiante: {
          include: {
            usuario: { select: { correo: true } },
            habilidades: { orderBy: { nombre: "asc" } },
            experiencias: { orderBy: [{ fechaFin: { sort: "desc", nulls: "first" } }, { fechaInicio: "desc" }] },
          },
        },
      },
    });
  }

  bandeja(convocatoriaId, { estado, q, orden }) {
    return this.modelo.findMany({
      where: {
        convocatoriaId,
        ...(estado ? { estado } : {}),
        ...(q
          ? {
              OR: [
                { estudiante: { nombres: { contains: q, mode: "insensitive" } } },
                { estudiante: { apellidos: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        estudiante: {
          select: {
            id: true, nombres: true, apellidos: true, carrera: true, ciclo: true, fotoUrl: true,
            habilidades: { select: { nombre: true, nivel: true } },
          },
        },
        _count: { select: { notas: true } },
      },
      orderBy: ORDEN_BANDEJA[orden] ?? ORDEN_BANDEJA.recientes,
    });
  }

  contarPorEstado(convocatoriaId) {
    return this.modelo.groupBy({ by: ["estado"], where: { convocatoriaId }, _count: { _all: true } });
  }

  findVarias(ids) {
    return this.modelo.findMany({
      where: { id: { in: ids } },
      select: { id: true, estado: true, convocatoria: { select: { empresaId: true } } },
    });
  }

  // Cambio de estado + registro en el historial: todo o nada
  cambiarEstados(cambios, nuevo, comentario) {
    return prisma.$transaction(
      cambios.flatMap(({ id, anterior }) => [
        this.modelo.update({ where: { id }, data: { estado: nuevo } }),
        prisma.historialEstado.create({
          data: { postulacionId: id, estadoAnterior: anterior, estadoNuevo: nuevo, comentario },
        }),
      ]),
    );
  }

  crearNota(postulacionId, empresaId, texto) {
    return prisma.notaInterna.create({ data: { postulacionId, empresaId, texto } });
  }
}

export const postulacionRepository = new PostulacionRepository();
