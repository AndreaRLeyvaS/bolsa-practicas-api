// HU-3 · Acceso a datos de la empresa.
import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";

class EmpresaRepository extends RepositoryBase {
  constructor() {
    super(prisma.empresa);
  }

  findByUsuarioId(usuarioId) {
    return this.modelo.findUnique({ where: { usuarioId }, include: { usuario: { select: { correo: true } } } });
  }

  findConUsuario(id) {
    return this.modelo.findUnique({ where: { id }, include: { usuario: { select: { correo: true, bloqueado: true } } } });
  }

  actualizar(id, datos) {
    return this.update(id, datos, { include: { usuario: { select: { correo: true } } } });
  }
}

export const empresaRepository = new EmpresaRepository();
