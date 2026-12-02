// Repositorio genérico: operaciones CRUD comunes sobre un modelo de Prisma.
// Cada repositorio concreto lo extiende y agrega sus consultas propias.
// Ningún controlador ni servicio usa "prisma" directamente: solo los repositorios.
export class RepositoryBase {
  /** @param {any} modelo  p. ej. prisma.usuario */
  constructor(modelo) {
    this.modelo = modelo;
  }

  findAll(opciones = {}) {
    return this.modelo.findMany(opciones);
  }

  findById(id, opciones = {}) {
    return this.modelo.findUnique({ where: { id: Number(id) }, ...opciones });
  }

  findOne(where, opciones = {}) {
    return this.modelo.findFirst({ where, ...opciones });
  }

  count(where = {}) {
    return this.modelo.count({ where });
  }

  create(data, opciones = {}) {
    return this.modelo.create({ data, ...opciones });
  }

  update(id, data, opciones = {}) {
    return this.modelo.update({ where: { id: Number(id) }, data, ...opciones });
  }

  remove(id) {
    return this.modelo.delete({ where: { id: Number(id) } });
  }
}
