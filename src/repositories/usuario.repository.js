import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";

const CON_PERFIL = { estudiante: true, empresa: true };
const CODIGOS_TRANSITORIOS = new Set(["ETIMEDOUT", "P1001", "P1017", "P2028"]);

async function reintentarLectura(operacion) {
  let ultimoError;
  for (let intento = 0; intento < 3; intento += 1) {
    try {
      return await operacion();
    } catch (error) {
      ultimoError = error;
      if (!CODIGOS_TRANSITORIOS.has(error?.code) || intento === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * (intento + 1)));
    }
  }
  throw ultimoError;
}

class UsuarioRepository extends RepositoryBase {
  constructor() {
    super(prisma.usuario);
  }

  findByCorreo(correo) {
    return reintentarLectura(() => this.modelo.findUnique({ where: { correo }, include: CON_PERFIL }));
  }

  findByIdConPerfil(id) {
    return this.findById(id, { include: CON_PERFIL });
  }

  async existeRuc(ruc) {
    const empresa = await reintentarLectura(() => prisma.empresa.findUnique({ where: { ruc }, select: { id: true } }));
    return Boolean(empresa);
  }

  // Crea el usuario y su perfil de estudiante en una sola operación (nested write).
  crearEstudiante({ correo, passwordHash, nombres, apellidos, carrera, ciclo }) {
    return this.create(
      {
        correo,
        passwordHash,
        rol: "ESTUDIANTE",
        estudiante: { create: { nombres, apellidos, carrera, ciclo } },
      },
      { include: CON_PERFIL },
    );
  }

  crearEmpresa({ correo, passwordHash, razonSocial, ruc, sector, tamano, telefono }) {
    return this.create(
      {
        correo,
        passwordHash,
        rol: "EMPRESA",
        empresa: { create: { razonSocial, ruc, sector, tamano, telefono } },
      },
      { include: CON_PERFIL },
    );
  }

  registrarIntentoFallido(id, intentos, bloqueoTemporalHasta = null) {
    return this.update(id, { intentosFallidos: intentos, bloqueoTemporalHasta });
  }

  reiniciarIntentos(id) {
    return this.update(id, { intentosFallidos: 0, bloqueoTemporalHasta: null });
  }

  actualizarPassword(id, passwordHash) {
    return this.update(id, { passwordHash, intentosFallidos: 0, bloqueoTemporalHasta: null });
  }
}

export const usuarioRepository = new UsuarioRepository();
