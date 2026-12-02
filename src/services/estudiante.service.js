// HU-2 · Reglas del perfil del estudiante.
import { estudianteRepository, habilidadRepository, experienciaRepository } from "../repositories/estudiante.repository.js";
import { notFound, conflict } from "../utils/HttpError.js";
import { CARRERAS } from "../utils/catalogos.js";

// Qué cuenta para el indicador de completitud (cada ítem pesa lo mismo)
const ITEMS_COMPLETITUD = [
  ["foto", "Agrega una foto", (e) => Boolean(e.fotoUrl)],
  ["telefono", "Agrega un teléfono de contacto", (e) => Boolean(e.telefono)],
  ["resumen", "Escribe tu resumen profesional", (e) => Boolean(e.resumen)],
  ["enlaces", "Agrega al menos un enlace (LinkedIn, GitHub o portafolio)", (e) => Boolean(e.linkedin || e.github || e.portafolio)],
  ["habilidades", "Registra al menos 3 habilidades", (e) => e.habilidades.length >= 3],
  ["experiencia", "Registra al menos una experiencia", (e) => e.experiencias.length >= 1],
];

export function calcularCompletitud(e) {
  const pendientes = ITEMS_COMPLETITUD.filter(([, , ok]) => !ok(e)).map(([clave, texto]) => ({ clave, texto }));
  // Los datos del registro (nombre, carrera, ciclo) ya cuentan como base
  const total = ITEMS_COMPLETITUD.length + 1;
  const porcentaje = Math.round(((total - pendientes.length) / total) * 100);
  return { porcentaje, pendientes };
}

export function aPerfil(e, { conContacto = true } = {}) {
  const perfil = {
    id: e.id,
    nombres: e.nombres,
    apellidos: e.apellidos,
    nombre: `${e.nombres} ${e.apellidos}`,
    carrera: e.carrera,
    carreraNombre: CARRERAS[e.carrera] ?? e.carrera,
    ciclo: e.ciclo,
    distrito: e.distrito,
    fotoUrl: e.fotoUrl,
    resumen: e.resumen,
    linkedin: e.linkedin,
    github: e.github,
    portafolio: e.portafolio,
    habilidades: e.habilidades,
    experiencias: e.experiencias,
    completitud: calcularCompletitud(e),
  };
  if (conContacto) {
    perfil.correo = e.usuario?.correo;
    perfil.telefono = e.telefono;
  }
  return perfil;
}

async function estudianteDe(usuarioId) {
  const e = await estudianteRepository.findByUsuarioId(usuarioId);
  if (!e) throw notFound("No se encontró el perfil del estudiante.");
  return e;
}

export async function obtenerMiPerfil(usuarioId) {
  const { id } = await estudianteDe(usuarioId);
  return aPerfil(await estudianteRepository.findPerfil({ id }));
}

export async function actualizarMiPerfil(usuarioId, datos) {
  const { id } = await estudianteDe(usuarioId);
  return aPerfil(await estudianteRepository.actualizar(id, datos));
}

// Vista pública: la ve la empresa (con contacto) o el propio estudiante.
export async function obtenerPerfilPublico(id, usuario) {
  const e = await estudianteRepository.findPerfil({ id });
  if (!e) throw notFound("Perfil no encontrado.");
  const esDueno = usuario?.id === e.usuarioId;
  if (usuario?.rol !== "EMPRESA" && usuario?.rol !== "ADMIN" && !esDueno) {
    throw notFound("Perfil no encontrado.");
  }
  return aPerfil(e, { conContacto: true });
}

// ── Habilidades ──
export async function crearHabilidad(usuarioId, datos) {
  const { id: estudianteId } = await estudianteDe(usuarioId);
  if (await habilidadRepository.existeNombre(estudianteId, datos.nombre)) {
    throw conflict("Ya registraste esa habilidad.", { nombre: "Ya registraste esa habilidad." });
  }
  return habilidadRepository.create({ ...datos, estudianteId });
}

export async function actualizarHabilidad(usuarioId, id, datos) {
  const { id: estudianteId } = await estudianteDe(usuarioId);
  if (!(await habilidadRepository.findDelEstudiante(id, estudianteId))) throw notFound("Habilidad no encontrada.");
  if (await habilidadRepository.existeNombre(estudianteId, datos.nombre, id)) {
    throw conflict("Ya registraste esa habilidad.", { nombre: "Ya registraste esa habilidad." });
  }
  return habilidadRepository.update(id, datos);
}

export async function eliminarHabilidad(usuarioId, id) {
  const { id: estudianteId } = await estudianteDe(usuarioId);
  if (!(await habilidadRepository.findDelEstudiante(id, estudianteId))) throw notFound("Habilidad no encontrada.");
  await habilidadRepository.remove(id);
}

// ── Experiencias ──
export async function crearExperiencia(usuarioId, datos) {
  const { id: estudianteId } = await estudianteDe(usuarioId);
  return experienciaRepository.create({ ...datos, estudianteId });
}

export async function actualizarExperiencia(usuarioId, id, datos) {
  const { id: estudianteId } = await estudianteDe(usuarioId);
  if (!(await experienciaRepository.findDelEstudiante(id, estudianteId))) throw notFound("Experiencia no encontrada.");
  return experienciaRepository.update(id, datos);
}

export async function eliminarExperiencia(usuarioId, id) {
  const { id: estudianteId } = await estudianteDe(usuarioId);
  if (!(await experienciaRepository.findDelEstudiante(id, estudianteId))) throw notFound("Experiencia no encontrada.");
  await experienciaRepository.remove(id);
}
