// HU-3 · Controladores de empresa y convocatorias.
import * as servicio from "../services/empresa.service.js";
import {
  validarPerfilEmpresa,
  validarConvocatoria,
  validarCambioEstado,
  validarFiltroMisConvocatorias,
} from "../validators/empresa.validator.js";
import { idParam } from "../utils/validacion.js";

export async function miEmpresa(req, res) {
  res.json(await servicio.obtenerMiEmpresa(req.usuario.id));
}

export async function actualizarMiEmpresa(req, res) {
  const datos = validarPerfilEmpresa(req.body);
  res.json(await servicio.actualizarMiEmpresa(req.usuario.id, datos));
}

export async function fichaPublica(req, res) {
  res.json(await servicio.obtenerFichaPublica(idParam(req.params.id)));
}

export async function misConvocatorias(req, res) {
  res.json(await servicio.listarMisConvocatorias(req.usuario.id, validarFiltroMisConvocatorias(req.query)));
}

export async function obtenerConvocatoria(req, res) {
  res.json(await servicio.obtenerMiConvocatoria(req.usuario.id, idParam(req.params.id)));
}

export async function crearConvocatoria(req, res) {
  const datos = validarConvocatoria(req.body);
  const creada = await servicio.crearConvocatoria(req.usuario.id, datos, { publicar: req.body.publicar === true });
  res.status(201).json(creada);
}

export async function actualizarConvocatoria(req, res) {
  const datos = validarConvocatoria(req.body);
  res.json(await servicio.actualizarConvocatoria(req.usuario.id, idParam(req.params.id), datos));
}

export async function eliminarConvocatoria(req, res) {
  await servicio.eliminarConvocatoria(req.usuario.id, idParam(req.params.id));
  res.status(204).end();
}

export async function cambiarEstado(req, res) {
  const estado = validarCambioEstado(req.body);
  res.json(await servicio.cambiarEstado(req.usuario.id, idParam(req.params.id), estado));
}

export async function duplicarConvocatoria(req, res) {
  res.status(201).json(await servicio.duplicarConvocatoria(req.usuario.id, idParam(req.params.id)));
}
