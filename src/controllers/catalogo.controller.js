// HU-4 · Controladores del catálogo y de las guardadas.
import * as servicio from "../services/catalogo.service.js";
import { validarFiltrosCatalogo } from "../validators/catalogo.validator.js";
import { idParam } from "../utils/validacion.js";

export async function buscar(req, res) {
  res.json(await servicio.buscar(validarFiltrosCatalogo(req.query), req.usuario));
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(idParam(req.params.id), req.usuario));
}

export async function resumen(req, res) {
  res.json(await servicio.resumen());
}

export async function listarGuardadas(req, res) {
  res.json(await servicio.listarGuardadas(req.usuario.id));
}

export async function guardar(req, res) {
  await servicio.guardar(req.usuario.id, idParam(req.params.convocatoriaId));
  res.status(204).end();
}

export async function quitar(req, res) {
  await servicio.quitar(req.usuario.id, idParam(req.params.convocatoriaId));
  res.status(204).end();
}
