// Lógica de negocio de la HU-1. No conoce Express (req/res) ni Prisma:
// recibe datos ya validados y usa los repositorios.
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { usuarioRepository } from "../repositories/usuario.repository.js";
import { tokenRecuperacionRepository } from "../repositories/tokenRecuperacion.repository.js";
import { conflict, unauthorized, forbidden, locked, badRequest, notFound } from "../utils/HttpError.js";

const RONDAS_BCRYPT = 10;
const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;
const MINUTOS_TOKEN_RECUPERACION = 30;

// ── utilidades ──────────────────────────────────────────────
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

function firmarToken(usuario) {
  return jwt.sign({ sub: usuario.id, rol: usuario.rol }, env.jwtSecret, { expiresIn: env.jwtExpira });
}

// Lo que el front puede ver de un usuario (nunca el hash de la contraseña).
export function aUsuarioPublico(u) {
  const base = { id: u.id, correo: u.correo, rol: u.rol, creadoEn: u.creadoEn };
  if (u.estudiante) {
    const { nombres, apellidos, carrera, ciclo } = u.estudiante;
    return { ...base, nombre: `${nombres} ${apellidos}`, estudiante: { id: u.estudiante.id, nombres, apellidos, carrera, ciclo } };
  }
  if (u.empresa) {
    const { razonSocial, ruc, sector, tamano, telefono } = u.empresa;
    return { ...base, nombre: razonSocial, empresa: { id: u.empresa.id, razonSocial, ruc, sector, tamano, telefono } };
  }
  return { ...base, nombre: "Administrador" };
}

const sesion = (usuario) => ({ token: firmarToken(usuario), usuario: aUsuarioPublico(usuario) });

// ── registro ────────────────────────────────────────────────
export async function registrarEstudiante(datos) {
  if (await usuarioRepository.findByCorreo(datos.correo)) {
    throw conflict("El correo ya está registrado.", { correo: "Ya existe una cuenta con este correo." });
  }
  const passwordHash = await bcrypt.hash(datos.password, RONDAS_BCRYPT);
  const usuario = await usuarioRepository.crearEstudiante({ ...datos, passwordHash });
  return sesion(usuario);
}

export async function registrarEmpresa(datos) {
  const errores = {};
  if (await usuarioRepository.findByCorreo(datos.correo)) errores.correo = "Ya existe una cuenta con este correo.";
  if (await usuarioRepository.existeRuc(datos.ruc)) errores.ruc = "Ya existe una empresa con este RUC.";
  if (Object.keys(errores).length) throw conflict("La empresa ya está registrada.", errores);

  const passwordHash = await bcrypt.hash(datos.password, RONDAS_BCRYPT);
  const usuario = await usuarioRepository.crearEmpresa({ ...datos, passwordHash });
  return sesion(usuario);
}

// ── inicio de sesión ────────────────────────────────────────
export async function login({ correo, password }) {
  const usuario = await usuarioRepository.findByCorreo(correo);
  // Mismo mensaje si el correo no existe: no revelamos qué cuentas hay.
  if (!usuario) throw unauthorized("Correo o contraseña incorrectos.");

  if (usuario.bloqueado) {
    throw forbidden("Tu cuenta está bloqueada. Comunícate con el administrador.");
  }

  const ahora = new Date();
  if (usuario.bloqueoTemporalHasta && usuario.bloqueoTemporalHasta > ahora) {
    throw locked("Demasiados intentos fallidos. Intenta nuevamente más tarde.", {
      bloqueadoHasta: usuario.bloqueoTemporalHasta,
    });
  }

  const ok = await bcrypt.compare(password, usuario.passwordHash);
  if (!ok) {
    // Si venía de un bloqueo ya vencido, se empieza a contar de nuevo.
    const previos = usuario.bloqueoTemporalHasta ? 0 : usuario.intentosFallidos;
    const intentos = previos + 1;
    if (intentos >= MAX_INTENTOS) {
      const hasta = new Date(ahora.getTime() + MINUTOS_BLOQUEO * 60_000);
      await usuarioRepository.registrarIntentoFallido(usuario.id, intentos, hasta);
      throw locked(`Demasiados intentos fallidos. Tu cuenta se bloqueó por ${MINUTOS_BLOQUEO} minutos.`, {
        bloqueadoHasta: hasta,
      });
    }
    await usuarioRepository.registrarIntentoFallido(usuario.id, intentos);
    throw unauthorized("Correo o contraseña incorrectos.", { intentosRestantes: MAX_INTENTOS - intentos });
  }

  if (usuario.intentosFallidos > 0 || usuario.bloqueoTemporalHasta) {
    await usuarioRepository.reiniciarIntentos(usuario.id);
  }
  return sesion(usuario);
}

// ── sesión actual ───────────────────────────────────────────
export async function obtenerUsuarioActual(id) {
  const usuario = await usuarioRepository.findByIdConPerfil(id);
  if (!usuario) throw notFound("Usuario no encontrado.");
  return aUsuarioPublico(usuario);
}

// ── cambio de contraseña (con sesión iniciada) ─────────────
export async function cambiarPassword(usuarioId, { passwordActual, passwordNueva }) {
  const usuario = await usuarioRepository.findById(usuarioId);
  if (!usuario) throw notFound("Usuario no encontrado.");
  const ok = await bcrypt.compare(passwordActual, usuario.passwordHash);
  if (!ok) throw badRequest("Revisa los campos marcados.", { passwordActual: "La contraseña actual no es correcta." });
  const passwordHash = await bcrypt.hash(passwordNueva, RONDAS_BCRYPT);
  await usuarioRepository.actualizarPassword(usuarioId, passwordHash);
}

// ── recuperación (sin sesión) ───────────────────────────────
export async function solicitarRecuperacion({ correo }) {
  const respuesta = {
    mensaje: "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña.",
  };
  const usuario = await usuarioRepository.findByCorreo(correo);
  if (!usuario || usuario.bloqueado) return respuesta;

  const token = crypto.randomBytes(32).toString("hex");
  const expiraEn = new Date(Date.now() + MINUTOS_TOKEN_RECUPERACION * 60_000);
  await tokenRecuperacionRepository.reemplazar(usuario.id, hashToken(token), expiraEn);

  // El alcance del proyecto excluye el envío real de correos: se simula.
  console.log(`[correo simulado] Recuperación para ${correo}: token=${token}`);
  if (env.simularCorreo) respuesta.tokenSimulado = token;
  return respuesta;
}

export async function restablecerPassword({ token, passwordNueva }) {
  const registro = await tokenRecuperacionRepository.findVigentePorHash(hashToken(token));
  if (!registro) {
    throw badRequest("El enlace de recuperación no es válido o ya expiró.", {
      token: "El enlace no es válido o ya expiró. Solicita uno nuevo.",
    });
  }
  const passwordHash = await bcrypt.hash(passwordNueva, RONDAS_BCRYPT);
  await tokenRecuperacionRepository.consumir(registro.id, registro.usuarioId, passwordHash);
}
