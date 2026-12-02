// Validaciones del servidor: se repiten aunque el front ya las haga.
// Cada función devuelve los datos limpios o lanza 400 con errores por campo.
import { badRequest } from "../utils/HttpError.js";
import { CARRERAS, CICLO_MIN, CICLO_MAX, SECTORES, TAMANOS, DOMINIO_ESTUDIANTE } from "../utils/catalogos.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOMBRE_RE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,60}$/;
const RUC_RE = /^(10|15|17|20)\d{9}$/;
const TELEFONO_RE = /^[0-9 ()+-]{7,20}$/;

const texto = (v) => (typeof v === "string" ? v.trim() : "");

export function validarPassword(password, campo, errores) {
  if (typeof password !== "string" || password.length === 0) {
    errores[campo] = "Ingresa una contraseña.";
  } else if (password.length < 8 || password.length > 72) {
    errores[campo] = "Debe tener entre 8 y 72 caracteres.";
  } else if (!/[A-Z]/.test(password) || !/\d/.test(password)) {
    errores[campo] = "Debe incluir al menos una mayúscula y un número.";
  }
}

function validarConfirmacion(body, errores) {
  // Solo se valida si el front la envía
  if (body.confirmarPassword !== undefined && body.confirmarPassword !== body.password) {
    errores.confirmarPassword = "Las contraseñas no coinciden.";
  }
}

function lanzarSiHayErrores(errores) {
  if (Object.keys(errores).length > 0) {
    throw badRequest("Revisa los campos marcados.", errores);
  }
}

export function validarRegistroEstudiante(body = {}) {
  const errores = {};
  const nombres = texto(body.nombres);
  const apellidos = texto(body.apellidos);
  const correo = texto(body.correo).toLowerCase();
  const carrera = texto(body.carrera);
  const ciclo = Number(body.ciclo);

  if (!NOMBRE_RE.test(nombres)) errores.nombres = "Ingresa nombres válidos (2 a 60 letras).";
  if (!NOMBRE_RE.test(apellidos)) errores.apellidos = "Ingresa apellidos válidos (2 a 60 letras).";
  if (!EMAIL_RE.test(correo)) errores.correo = "Ingresa un correo válido.";
  else if (!correo.endsWith(DOMINIO_ESTUDIANTE))
    errores.correo = `Usa tu correo institucional (${DOMINIO_ESTUDIANTE}).`;
  if (!(carrera in CARRERAS)) errores.carrera = "Selecciona una carrera válida.";
  if (!Number.isInteger(ciclo) || ciclo < CICLO_MIN || ciclo > CICLO_MAX)
    errores.ciclo = `Selecciona un ciclo entre ${CICLO_MIN} y ${CICLO_MAX}.`;
  validarPassword(body.password, "password", errores);
  validarConfirmacion(body, errores);

  lanzarSiHayErrores(errores);
  return { nombres, apellidos, correo, carrera, ciclo, password: body.password };
}

export function validarRegistroEmpresa(body = {}) {
  const errores = {};
  const razonSocial = texto(body.razonSocial);
  const ruc = texto(body.ruc);
  const sector = texto(body.sector);
  const tamano = texto(body.tamano);
  const correo = texto(body.correo).toLowerCase();
  const telefono = texto(body.telefono);

  if (razonSocial.length < 3 || razonSocial.length > 120)
    errores.razonSocial = "Ingresa la razón social (3 a 120 caracteres).";
  if (!RUC_RE.test(ruc)) errores.ruc = "El RUC debe tener 11 dígitos y empezar con 10, 15, 17 o 20.";
  if (!SECTORES.includes(sector)) errores.sector = "Selecciona un sector válido.";
  if (!TAMANOS.includes(tamano)) errores.tamano = "Selecciona un tamaño válido.";
  if (!EMAIL_RE.test(correo)) errores.correo = "Ingresa un correo válido.";
  if (!TELEFONO_RE.test(telefono)) errores.telefono = "Ingresa un teléfono válido.";
  validarPassword(body.password, "password", errores);
  validarConfirmacion(body, errores);

  lanzarSiHayErrores(errores);
  return { razonSocial, ruc, sector, tamano, correo, telefono, password: body.password };
}

export function validarLogin(body = {}) {
  const errores = {};
  const correo = texto(body.correo).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!correo) errores.correo = "Ingresa tu correo.";
  if (!password) errores.password = "Ingresa tu contraseña.";
  lanzarSiHayErrores(errores);
  return { correo, password };
}

export function validarCambioPassword(body = {}) {
  const errores = {};
  if (!body.passwordActual) errores.passwordActual = "Ingresa tu contraseña actual.";
  validarPassword(body.passwordNueva, "passwordNueva", errores);
  if (body.passwordActual && body.passwordActual === body.passwordNueva)
    errores.passwordNueva = "La nueva contraseña debe ser distinta a la actual.";
  if (body.confirmarPassword !== undefined && body.confirmarPassword !== body.passwordNueva)
    errores.confirmarPassword = "Las contraseñas no coinciden.";
  lanzarSiHayErrores(errores);
  return { passwordActual: body.passwordActual, passwordNueva: body.passwordNueva };
}

export function validarSolicitudRecuperacion(body = {}) {
  const correo = texto(body.correo).toLowerCase();
  if (!EMAIL_RE.test(correo)) throw badRequest("Revisa los campos marcados.", { correo: "Ingresa un correo válido." });
  return { correo };
}

export function validarRestablecer(body = {}) {
  const errores = {};
  const token = texto(body.token);
  if (!token) errores.token = "El enlace de recuperación no es válido.";
  validarPassword(body.passwordNueva, "passwordNueva", errores);
  if (body.confirmarPassword !== undefined && body.confirmarPassword !== body.passwordNueva)
    errores.confirmarPassword = "Las contraseñas no coinciden.";
  lanzarSiHayErrores(errores);
  return { token, passwordNueva: body.passwordNueva };
}
