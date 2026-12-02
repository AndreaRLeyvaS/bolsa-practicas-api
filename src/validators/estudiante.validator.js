// HU-2 · Validaciones del perfil, habilidades y experiencias.
import { CARRERAS, CICLO_MIN, CICLO_MAX, DISTRITOS, NIVELES } from "../utils/catalogos.js";
import { texto, textoOpcional, lanzarSiHayErrores, largo, entero, url, fecha } from "../utils/validacion.js";

const NOMBRE_RE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,60}$/;
const TELEFONO_RE = /^[0-9 ()+-]{7,20}$/;

export function validarPerfil(body = {}) {
  const errores = {};
  const nombres = texto(body.nombres);
  const apellidos = texto(body.apellidos);
  const carrera = texto(body.carrera);
  const telefono = textoOpcional(body.telefono);
  const distrito = textoOpcional(body.distrito);
  const resumen = textoOpcional(body.resumen);

  if (!NOMBRE_RE.test(nombres)) errores.nombres = "Ingresa nombres válidos (2 a 60 letras).";
  if (!NOMBRE_RE.test(apellidos)) errores.apellidos = "Ingresa apellidos válidos (2 a 60 letras).";
  if (!(carrera in CARRERAS)) errores.carrera = "Selecciona una carrera válida.";
  const ciclo = entero(body.ciclo, CICLO_MIN, CICLO_MAX, "ciclo", errores, "Selecciona un ciclo válido.");
  if (telefono && !TELEFONO_RE.test(telefono)) errores.telefono = "Ingresa un teléfono válido.";
  if (distrito && !DISTRITOS.includes(distrito)) errores.distrito = "Selecciona un distrito válido.";
  if (resumen) largo(resumen, 20, 1000, "resumen", errores, "El resumen debe tener entre 20 y 1000 caracteres.");

  const datos = {
    nombres,
    apellidos,
    carrera,
    ciclo,
    telefono,
    distrito,
    resumen,
    fotoUrl: url(textoOpcional(body.fotoUrl), "fotoUrl", errores),
    linkedin: url(textoOpcional(body.linkedin), "linkedin", errores),
    github: url(textoOpcional(body.github), "github", errores),
    portafolio: url(textoOpcional(body.portafolio), "portafolio", errores),
  };
  lanzarSiHayErrores(errores);
  return datos;
}

export function validarHabilidad(body = {}) {
  const errores = {};
  const nombre = texto(body.nombre);
  const nivel = texto(body.nivel);
  largo(nombre, 2, 40, "nombre", errores, "Ingresa una habilidad (2 a 40 caracteres).");
  if (!(nivel in NIVELES)) errores.nivel = "Selecciona un nivel de dominio.";
  lanzarSiHayErrores(errores);
  return { nombre, nivel };
}

export function validarExperiencia(body = {}) {
  const errores = {};
  const cargo = texto(body.cargo);
  const organizacion = texto(body.organizacion);
  const descripcion = textoOpcional(body.descripcion);
  largo(cargo, 2, 80, "cargo", errores, "Ingresa el cargo (2 a 80 caracteres).");
  largo(organizacion, 2, 80, "organizacion", errores, "Ingresa la organización (2 a 80 caracteres).");
  if (descripcion) largo(descripcion, 0, 600, "descripcion", errores, "Máximo 600 caracteres.");

  const fechaInicio = fecha(body.fechaInicio, "fechaInicio", errores);
  const fechaFin = fecha(body.fechaFin, "fechaFin", errores, { opcional: true });
  const hoy = new Date();
  if (fechaInicio && fechaInicio > hoy) errores.fechaInicio = "La fecha de inicio no puede estar en el futuro.";
  if (fechaInicio && fechaFin && fechaFin < fechaInicio) errores.fechaFin = "Debe ser posterior a la fecha de inicio.";

  lanzarSiHayErrores(errores);
  return { cargo, organizacion, descripcion, fechaInicio, fechaFin };
}
