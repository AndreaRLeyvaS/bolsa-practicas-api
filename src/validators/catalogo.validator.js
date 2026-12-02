// HU-4 · Lectura de los filtros del catálogo (vienen en la URL: ?q=&carreras=...)
import { CARRERAS, MODALIDADES, JORNADAS, DISTRITOS } from "../utils/catalogos.js";
import { texto, lista } from "../utils/validacion.js";

const ORDENES = ["recientes", "cierre", "subvencion"];

export function validarFiltrosCatalogo(query = {}) {
  const pagina = Math.max(1, Number.parseInt(query.pagina, 10) || 1);
  const porPagina = Math.min(50, Math.max(1, Number.parseInt(query.porPagina, 10) || 10));
  const subvencionMin = Math.max(0, Number.parseInt(query.subvencionMin, 10) || 0);
  const orden = ORDENES.includes(query.orden) ? query.orden : "recientes";

  // Valores fuera de catálogo se ignoran en vez de dar error: es una búsqueda
  return {
    q: texto(query.q).slice(0, 80),
    carreras: lista(query.carreras).filter((c) => c in CARRERAS),
    modalidades: lista(query.modalidad).filter((m) => m in MODALIDADES),
    jornadas: lista(query.jornada).filter((j) => j in JORNADAS),
    distritos: lista(query.distritos).filter((d) => DISTRITOS.includes(d)),
    subvencionMin,
    orden,
    pagina,
    porPagina,
  };
}
