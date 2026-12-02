// HU-4 · Convocatorias guardadas por el estudiante.
import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";
import { EMPRESA_RESUMEN } from "./convocatoria.repository.js";

class GuardadaRepository extends RepositoryBase {
  constructor() {
    super(prisma.convocatoriaGuardada);
  }

  listarDeEstudiante(estudianteId) {
    return this.modelo.findMany({
      where: { estudianteId },
      include: { convocatoria: { include: { empresa: EMPRESA_RESUMEN } } },
      orderBy: { creadoEn: "desc" },
    });
  }

  idsGuardados(estudianteId, convocatoriaIds) {
    return this.modelo.findMany({
      where: { estudianteId, convocatoriaId: { in: convocatoriaIds } },
      select: { convocatoriaId: true },
    });
  }

  guardar(estudianteId, convocatoriaId) {
    // upsert: guardar dos veces no es un error
    return this.modelo.upsert({
      where: { estudianteId_convocatoriaId: { estudianteId, convocatoriaId } },
      update: {},
      create: { estudianteId, convocatoriaId },
    });
  }

  quitar(estudianteId, convocatoriaId) {
    return this.modelo.deleteMany({ where: { estudianteId, convocatoriaId } });
  }
}

export const guardadaRepository = new GuardadaRepository();
