// HU-3 · Validaciones del perfil de empresa y de las convocatorias.
import { SECTORES, TAMANOS, DISTRITOS, CARRERAS, MODALIDADES, JORNADAS, CICLO_MIN, CICLO_MAX, ESTADOS_CONVOCATORIA } from "../utils/catalogos.js";
import { texto, textoOpcional, lanzarSiHayErrores, largo, entero, url, fecha, lista } from "../utils/validacion.js";
import { badRequest } from "../utils/HttpError.js";
import { hoy } from "../utils/fechas.js";

const TELEFONO_RE = /^[0-9 ()+-]{7,20}$/;

export function validarPerfilEmpresa(body = {}) {
  const errores = {};
  const razonSocial = texto(body.razonSocial);
  const sector = texto(body.sector);
  const tamano = texto(body.tamano);
  const telefono = texto(body.telefono);
  const distrito = textoOpcional(body.distrito);
  const descripcion = textoOpcional(body.descripcion);

  largo(razonSocial, 3, 120, "razonSocial", errores, "Ingresa la razón social (3 a 120 caracteres).");
  if (!SECTORES.includes(sector)) errores.sector = "Selecciona un sector válido.";
  if (!TAMANOS.includes(tamano)) errores.tamano = "Selecciona un tamaño válido.";
  if (!TELEFONO_RE.test(telefono)) errores.telefono = "Ingresa un teléfono válido.";
  if (distrito && !DISTRITOS.includes(distrito)) errores.distrito = "Selecciona un distrito válido.";
  if (descripcion) largo(descripcion, 30, 1500, "descripcion", errores, "La descripción debe tener entre 30 y 1500 caracteres.");

  const datos = {
    razonSocial,
    sector,
    tamano,
    telefono,
    distrito,
    descripcion,
    sitioWeb: url(textoOpcional(body.sitioWeb), "sitioWeb", errores),
    logoUrl: url(textoOpcional(body.logoUrl), "logoUrl", errores),
  };
  lanzarSiHayErrores(errores);
  return datos;
}

export function validarConvocatoria(body = {}) {
  const errores = {};
  const puesto = texto(body.puesto);
  const descripcion = texto(body.descripcion);
  const funciones = lista(Array.isArray(body.funciones) ? body.funciones : texto(body.funciones).split("\n"));
  const carreras = [...new Set(lista(body.carreras))];
  const habilidades = [...new Set(lista(body.habilidades))];
  const modalidad = texto(body.modalidad);
  const jornada = texto(body.jornada);
  const distrito = texto(body.distrito);

  largo(puesto, 5, 100, "puesto", errores, "Ingresa el puesto (5 a 100 caracteres).");
  largo(descripcion, 30, 2000, "descripcion", errores, "La descripción debe tener entre 30 y 2000 caracteres.");
  if (funciones.length === 0) errores.funciones = "Ingresa al menos una función (una por línea).";
  if (carreras.length === 0) errores.carreras = "Selecciona al menos una carrera.";
  else if (carreras.some((c) => !(c in CARRERAS))) errores.carreras = "Hay una carrera no válida.";
  if (habilidades.length > 15) errores.habilidades = "Máximo 15 habilidades.";
  if (!(modalidad in MODALIDADES)) errores.modalidad = "Selecciona una modalidad.";
  if (!(jornada in JORNADAS)) errores.jornada = "Selecciona una jornada.";
  if (!DISTRITOS.includes(distrito)) errores.distrito = "Selecciona un distrito.";
  const cicloMinimo = entero(body.cicloMinimo, CICLO_MIN, CICLO_MAX, "cicloMinimo", errores, "Selecciona el ciclo mínimo.");
  const subvencion = entero(body.subvencion, 500, 20000, "subvencion", errores, "La subvención debe estar entre S/ 500 y S/ 20,000.");
  const duracionMeses = entero(body.duracionMeses, 1, 24, "duracionMeses", errores, "La duración debe ser de 1 a 24 meses.");
  const vacantes = entero(body.vacantes, 1, 50, "vacantes", errores, "Las vacantes deben ser de 1 a 50.");
  const fechaCierre = fecha(body.fechaCierre, "fechaCierre", errores);
  if (fechaCierre && fechaCierre < hoy()) errores.fechaCierre = "La fecha de cierre no puede estar en el pasado.";

  lanzarSiHayErrores(errores);
  return {
    puesto,
    descripcion,
    funciones: funciones.join("\n"),
    carreras,
    habilidades,
    modalidad,
    jornada,
    distrito,
    cicloMinimo,
    subvencion,
    duracionMeses,
    vacantes,
    fechaCierre,
  };
}

export function validarCambioEstado(body = {}) {
  const estado = texto(body.estado);
  if (!(estado in ESTADOS_CONVOCATORIA)) {
    throw badRequest("Revisa los campos marcados.", { estado: "Estado no válido." });
  }
  return estado;
}

export function validarFiltroMisConvocatorias(query = {}) {
  const estado = texto(query.estado);
  return { estado: estado in ESTADOS_CONVOCATORIA ? estado : undefined, q: texto(query.q) || undefined };
}
