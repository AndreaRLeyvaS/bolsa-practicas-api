import { HttpError } from "../utils/HttpError.js";

export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.originalUrl}` });
}

// Middleware de errores: convierte cualquier error en una respuesta JSON con su código HTTP.
// eslint-disable-next-line no-unused-vars
export function manejoErrores(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...err.extra });
  }
  // JSON mal formado en el body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido." });
  }
  // Errores conocidos de Prisma (semana 11)
  if (err.code === "P2002") {
    const campos = [].concat(err.meta?.target ?? []).join(", ");
    return res.status(409).json({ error: `Ya existe un registro con ese valor${campos ? ` (${campos})` : ""}.` });
  }
  if (err.code === "P2003") return res.status(409).json({ error: "El registro está relacionado con otros datos." });
  if (err.code === "P2025") return res.status(404).json({ error: "Registro no encontrado." });
  if (["ETIMEDOUT", "P1001", "P1017", "P2028"].includes(err.code)) {
    return res.status(503).json({ error: "La base de datos se está activando. Intenta nuevamente en unos segundos." });
  }

  console.error(err);
  res.status(500).json({ error: "Error interno del servidor." });
}
