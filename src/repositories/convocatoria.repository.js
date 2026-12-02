// HU-3 · Acceso a datos de las convocatorias (escritura solo desde HU-3).
// HU-4 y HU-5 usan las consultas de lectura de aquí.
import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";
import { hoy } from "../utils/fechas.js";

export const EMPRESA_RESUMEN = {
  select: { id: true, razonSocial: true, sector: true, distrito: true, logoUrl: true },
};

// Condición de "vigente": publicada y con fecha de cierre hoy o después
export const whereVigente = () => ({ estado: "PUBLICADA", fechaCierre: { gte: hoy() } });

class ConvocatoriaRepository extends RepositoryBase {
  constructor() {
    super(prisma.convocatoria);
  }

  findConEmpresa(id) {
    return this.modelo.findUnique({ where: { id }, include: { empresa: EMPRESA_RESUMEN } });
  }

  listarDeEmpresa(empresaId, { estado, q }) {
    return this.modelo.findMany({
      where: {
        empresaId,
        ...(estado ? { estado } : {}),
        ...(q ? { puesto: { contains: q, mode: "insensitive" } } : {}),
      },
      include: {
        _count: { select: { postulaciones: { where: { estado: { not: "RETIRADA" } } } } },
      },
      orderBy: { actualizadoEn: "desc" },
    });
  }

  contarPorEstado(empresaId) {
    return this.modelo.groupBy({ by: ["estado"], where: { empresaId }, _count: { _all: true } });
  }

  vigentesDeEmpresa(empresaId) {
    return this.modelo.findMany({
      where: { empresaId, ...whereVigente() },
      include: { empresa: EMPRESA_RESUMEN },
      orderBy: { fechaCierre: "asc" },
    });
  }

  contarPostulaciones(id) {
    return prisma.postulacion.count({ where: { convocatoriaId: id } });
  }

  // ── Consultas de catálogo (HU-4) ──
  buscar({ where, orderBy, skip, take }) {
    return prisma.$transaction([
      this.modelo.findMany({ where, orderBy, skip, take, include: { empresa: EMPRESA_RESUMEN } }),
      this.modelo.count({ where }),
    ]);
  }

  carrerasDeVigentes() {
    return this.modelo.findMany({ where: whereVigente(), select: { carreras: true } });
  }

  distritosDeVigentes() {
    return this.modelo.findMany({ where: whereVigente(), select: { distrito: true }, distinct: ["distrito"] });
  }
}

export const convocatoriaRepository = new ConvocatoriaRepository();
