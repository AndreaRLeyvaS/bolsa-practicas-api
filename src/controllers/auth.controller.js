// Controladores: leen la petición, llaman al servicio y responden con el código HTTP.
// No acceden a la base de datos. En Express 5 los errores de funciones async
// llegan solos al middleware de errores.
import * as authService from "../services/auth.service.js";
import {
  validarRegistroEstudiante,
  validarRegistroEmpresa,
  validarLogin,
  validarCambioPassword,
  validarSolicitudRecuperacion,
  validarRestablecer,
} from "../validators/auth.validator.js";

export async function registrarEstudiante(req, res) {
  const datos = validarRegistroEstudiante(req.body);
  const sesion = await authService.registrarEstudiante(datos);
  res.status(201).json(sesion);
}

export async function registrarEmpresa(req, res) {
  const datos = validarRegistroEmpresa(req.body);
  const sesion = await authService.registrarEmpresa(datos);
  res.status(201).json(sesion);
}

export async function login(req, res) {
  const datos = validarLogin(req.body);
  const sesion = await authService.login(datos);
  res.status(200).json(sesion);
}

// Con JWT la sesión vive en el cliente: cerrar sesión = el front borra el token.
// El endpoint existe para que el flujo sea explícito y quede en la API REST.
export async function logout(req, res) {
  res.status(204).end();
}

export async function me(req, res) {
  const usuario = await authService.obtenerUsuarioActual(req.usuario.id);
  res.status(200).json(usuario);
}

export async function cambiarPassword(req, res) {
  const datos = validarCambioPassword(req.body);
  await authService.cambiarPassword(req.usuario.id, datos);
  res.status(204).end();
}

export async function solicitarRecuperacion(req, res) {
  const datos = validarSolicitudRecuperacion(req.body);
  const respuesta = await authService.solicitarRecuperacion(datos);
  res.status(200).json(respuesta);
}

export async function restablecerPassword(req, res) {
  const datos = validarRestablecer(req.body);
  await authService.restablecerPassword(datos);
  res.status(204).end();
}
