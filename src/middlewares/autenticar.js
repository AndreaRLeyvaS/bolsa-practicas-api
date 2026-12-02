import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { unauthorized, forbidden } from "../utils/HttpError.js";

// Exige "Authorization: Bearer <token>". Deja en req.usuario = { id, rol }.
export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return next(unauthorized("Debes iniciar sesión."));
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.usuario = { id: Number(payload.sub), rol: payload.rol };
    next();
  } catch {
    next(unauthorized("Tu sesión expiró. Vuelve a iniciar sesión."));
  }
}

// Para rutas públicas que muestran algo extra si hay sesión (p. ej. el catálogo
// marca "guardada" o "ya postulaste"). Sin token, o con token vencido, sigue como visitante.
export function autenticacionOpcional(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  if (tipo === "Bearer" && token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      req.usuario = { id: Number(payload.sub), rol: payload.rol };
    } catch {
      // token inválido: se atiende como visitante
    }
  }
  next();
}

// Uso: router.get("/ruta", autenticar, autorizar("EMPRESA"), controlador)
// Todas las historias reutilizan este middleware para proteger sus rutas por rol.
export function autorizar(...roles) {
  return (req, res, next) => {
    if (!req.usuario) return next(unauthorized("Debes iniciar sesión."));
    if (!roles.includes(req.usuario.rol)) {
      return next(forbidden("No tienes permiso para acceder a este recurso."));
    }
    next();
  };
}
