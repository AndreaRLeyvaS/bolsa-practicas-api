import { prisma } from "../lib/prisma.js";
import { RepositoryBase } from "./RepositoryBase.js";

class TokenRecuperacionRepository extends RepositoryBase {
  constructor() {
    super(prisma.tokenRecuperacion);
  }

  findVigentePorHash(tokenHash) {
    return this.modelo.findFirst({
      where: { tokenHash, usadoEn: null, expiraEn: { gt: new Date() } },
    });
  }

  // Invalida tokens anteriores del usuario y crea uno nuevo.
  async reemplazar(usuarioId, tokenHash, expiraEn) {
    return prisma.$transaction([
      this.modelo.updateMany({
        where: { usuarioId, usadoEn: null },
        data: { usadoEn: new Date() },
      }),
      this.modelo.create({ data: { usuarioId, tokenHash, expiraEn } }),
    ]);
  }

  // Cambia la contraseña y marca el token como usado: todo o nada.
  async consumir(tokenId, usuarioId, passwordHash) {
    return prisma.$transaction([
      this.modelo.update({ where: { id: tokenId }, data: { usadoEn: new Date() } }),
      prisma.usuario.update({
        where: { id: usuarioId },
        data: { passwordHash, intentosFallidos: 0, bloqueoTemporalHasta: null },
      }),
    ]);
  }
}

export const tokenRecuperacionRepository = new TokenRecuperacionRepository();
