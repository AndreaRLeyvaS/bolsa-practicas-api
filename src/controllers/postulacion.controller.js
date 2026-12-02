// HU-5 · Controladores de postulaciones.
import * as servicio from "../services/postulacion.service.js";
import {
  validarPostular,
  validarFiltroEstado,
  validarFiltrosBandeja,
  validarCambioEstado,
  validarLote,
  validarNota,
} from "../validators/postulacion.validator.js";
import { idParam } from "../utils/validacion.js";

export async function previa(req, res) {
  res.json(await servicio.previa(req.usuario.id, idParam(req.params.convocatoriaId)));
}

export async function postular(req, res) {
  res.status(201).json(await servicio.postular(req.usuario.id, validarPostular(req.body)));
}

export async function mias(req, res) {
  res.json(await servicio.misPostulaciones(req.usuario.id, validarFiltroEstado(req.query)));
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(idParam(req.params.id), req.usuario));
}

export async function retirar(req, res) {
  res.json(await servicio.retirar(req.usuario.id, idParam(req.params.id)));
}

export async function bandeja(req, res) {
  res.json(await servicio.bandeja(req.usuario.id, idParam(req.params.id), validarFiltrosBandeja(req.query)));
}

export async function cambiarEstado(req, res) {
  const datos = validarCambioEstado(req.body);
  res.json(await servicio.cambiarEstado(req.usuario.id, [idParam(req.params.id)], datos));
}

export async function cambiarEstadoLote(req, res) {
  const { ids, ...datos } = validarLote(req.body);
  res.json(await servicio.cambiarEstado(req.usuario.id, ids, datos));
}

export async function agregarNota(req, res) {
  const texto = validarNota(req.body);
  res.status(201).json(await servicio.agregarNota(req.usuario.id, idParam(req.params.id), texto));
}
