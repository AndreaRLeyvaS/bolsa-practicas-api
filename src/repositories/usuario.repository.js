import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";

const CON_PERFIL = { estudiante: true, empresa: true };

class UsuarioRepository extends RepositoryBase {
  constructor() {
    super(prisma.usuario);
  }

  findByCorreo(correo) {
    return this.modelo.findUnique({ where: { correo }, include: CON_PERFIL });
  }

  findByIdConPerfil(id) {
    return this.findById(id, { include: CON_PERFIL });
  }

  async existeRuc(ruc) {
    const empresa = await prisma.empresa.findUnique({ where: { ruc }, select: { id: true } });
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
