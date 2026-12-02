// Error con código HTTP. Los servicios lo lanzan y el middleware de errores
// lo convierte en respuesta JSON.
export class HttpError extends Error {
  constructor(status, mensaje, extra = {}) {
    super(mensaje);
    this.status = status;
    this.extra = extra; // p. ej. { errores: { correo: "..." } }
  }
}

export const badRequest = (mensaje, errores) => new HttpError(400, mensaje, errores ? { errores } : {});
export const unauthorized = (mensaje, extra) => new HttpError(401, mensaje, extra);
export const forbidden = (mensaje) => new HttpError(403, mensaje);
export const notFound = (mensaje) => new HttpError(404, mensaje);
export const conflict = (mensaje, errores) => new HttpError(409, mensaje, errores ? { errores } : {});
export const locked = (mensaje, extra) => new HttpError(423, mensaje, extra);
