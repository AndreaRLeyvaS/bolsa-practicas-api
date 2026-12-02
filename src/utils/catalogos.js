// Valores admitidos (parte del "contrato de datos" del grupo).
// El front no los escribe a mano: los pide en GET /api/catalogos.
export const CARRERAS = {
  sistemas: "Ingeniería de Sistemas",
  industrial: "Ingeniería Industrial",
  civil: "Ingeniería Civil",
  administracion: "Administración",
  marketing: "Marketing",
  economia: "Economía",
  contabilidad: "Contabilidad y Finanzas",
  negocios: "Negocios Internacionales",
  comunicaciones: "Comunicaciones",
  derecho: "Derecho",
  psicologia: "Psicología",
  arquitectura: "Arquitectura",
};

export const CICLO_MIN = 1;
export const CICLO_MAX = 12;

export const SECTORES = [
  "Consultora",
  "Banca y finanzas",
  "Tecnología",
  "Retail",
  "Industria",
  "Minería y energía",
  "Telecomunicaciones",
  "Salud",
  "Consumo masivo",
  "Sector público",
  "Otro",
];

export const TAMANOS = [
  "De 1 a 10 colaboradores",
  "De 11 a 50 colaboradores",
  "De 51 a 200 colaboradores",
  "Más de 200 colaboradores",
];

export const DISTRITOS = [
  "Barranco",
  "Cercado de Lima",
  "Jesús María",
  "La Molina",
  "Lince",
  "Magdalena del Mar",
  "Miraflores",
  "San Borja",
  "San Isidro",
  "San Miguel",
  "Santiago de Surco",
  "Surquillo",
  "Callao",
];

// Enums de Prisma con su texto para mostrar
export const MODALIDADES = { PRESENCIAL: "Presencial", HIBRIDO: "Híbrido", REMOTO: "Remoto" };
export const JORNADAS = { MEDIO_TIEMPO: "Medio tiempo", TIEMPO_COMPLETO: "Tiempo completo" };
export const NIVELES = { BASICO: "Básico", INTERMEDIO: "Intermedio", AVANZADO: "Avanzado" };
export const ESTADOS_CONVOCATORIA = { BORRADOR: "Borrador", PUBLICADA: "Publicada", CERRADA: "Cerrada" };
export const ESTADOS_POSTULACION = {
  RECIBIDA: "Recibida",
  EN_REVISION: "En revisión",
  ACEPTADA: "Aceptada",
  DESCARTADA: "Descartada",
  RETIRADA: "Retirada",
};

export const DOMINIO_ESTUDIANTE = "@aloe.ulima.edu.pe";

// Convierte { CLAVE: "Texto" } en [{ valor, etiqueta }] para los <select>
export const aOpciones = (obj) => Object.entries(obj).map(([valor, etiqueta]) => ({ valor, etiqueta }));
