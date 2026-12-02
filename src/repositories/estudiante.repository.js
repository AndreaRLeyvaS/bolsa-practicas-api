// HU-2 · Acceso a datos del perfil del estudiante, sus habilidades y experiencias.
import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";

const PERFIL_COMPLETO = {
  usuario: { select: { correo: true, creadoEn: true } },
  habilidades: { orderBy: { nombre: "asc" } },
  // Orden cronológico: la experiencia actual (sin fecha fin) y la más reciente primero
  experiencias: { orderBy: [{ fechaFin: { sort: "desc", nulls: "first" } }, { fechaInicio: "desc" }] },
};

class EstudianteRepository extends RepositoryBase {
  constructor() {
    super(prisma.estudiante);
  }

  findByUsuarioId(usuarioId) {
    return this.modelo.findUnique({ where: { usuarioId } });
  }

  findPerfil(where) {
    return this.modelo.findUnique({ where, include: PERFIL_COMPLETO });
  }

  actualizar(id, datos) {
    return this.update(id, datos, { include: PERFIL_COMPLETO });
  }
}

class HabilidadRepository extends RepositoryBase {
  constructor() {
    super(prisma.habilidad);
  }

  findDelEstudiante(id, estudianteId) {
    return this.findOne({ id, estudianteId });
  }

  existeNombre(estudianteId, nombre, excluirId = 0) {
    return this.modelo.findFirst({
      where: { estudianteId, nombre: { equals: nombre, mode: "insensitive" }, id: { not: excluirId } },
    });
  }
}

class ExperienciaRepository extends RepositoryBase {
  constructor() {
    super(prisma.experiencia);
  }

  findDelEstudiante(id, estudianteId) {
    return this.findOne({ id, estudianteId });
  }
}

export const estudianteRepository = new EstudianteRepository();
export const habilidadRepository = new HabilidadRepository();
export const experienciaRepository = new ExperienciaRepository();
