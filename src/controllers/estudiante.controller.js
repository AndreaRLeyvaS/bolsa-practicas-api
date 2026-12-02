// HU-2 · Controladores del perfil del estudiante.
import * as servicio from "../services/estudiante.service.js";
import { validarPerfil, validarHabilidad, validarExperiencia } from "../validators/estudiante.validator.js";
import { idParam } from "../utils/validacion.js";

export async function miPerfil(req, res) {
  res.json(await servicio.obtenerMiPerfil(req.usuario.id));
}

export async function actualizarMiPerfil(req, res) {
  const datos = validarPerfil(req.body);
  res.json(await servicio.actualizarMiPerfil(req.usuario.id, datos));
}

export async function perfilPublico(req, res) {
  res.json(await servicio.obtenerPerfilPublico(idParam(req.params.id), req.usuario));
}

export async function crearHabilidad(req, res) {
  const datos = validarHabilidad(req.body);
  res.status(201).json(await servicio.crearHabilidad(req.usuario.id, datos));
}

export async function actualizarHabilidad(req, res) {
  const datos = validarHabilidad(req.body);
  res.json(await servicio.actualizarHabilidad(req.usuario.id, idParam(req.params.id), datos));
}

export async function eliminarHabilidad(req, res) {
  await servicio.eliminarHabilidad(req.usuario.id, idParam(req.params.id));
  res.status(204).end();
}

export async function crearExperiencia(req, res) {
  const datos = validarExperiencia(req.body);
  res.status(201).json(await servicio.crearExperiencia(req.usuario.id, datos));
}

export async function actualizarExperiencia(req, res) {
  const datos = validarExperiencia(req.body);
  res.json(await servicio.actualizarExperiencia(req.usuario.id, idParam(req.params.id), datos));
}

export async function eliminarExperiencia(req, res) {
  await servicio.eliminarExperiencia(req.usuario.id, idParam(req.params.id));
  res.status(204).end();
}
