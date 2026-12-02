import { Router } from "express";
import authRoutes from "./auth.routes.js";
import estudianteRoutes from "./estudiante.routes.js";
import { empresaRoutes, convocatoriaRoutes } from "./empresa.routes.js";
import { catalogoRoutes, guardadaRoutes } from "./catalogo.routes.js";
import postulacionRoutes from "./postulacion.routes.js";
import {
  CARRERAS, CICLO_MIN, CICLO_MAX, SECTORES, TAMANOS, DISTRITOS,
  MODALIDADES, JORNADAS, NIVELES, ESTADOS_CONVOCATORIA, ESTADOS_POSTULACION, aOpciones,
} from "../utils/catalogos.js";

const router = Router();

// Índice: lo que se ve al abrir /api en el navegador
router.get("/", (req, res) => {
  res.json({
    api: "Bolsa de Prácticas · PrácticaLima",
    estado: "ok",
    rutas: {
      salud: "GET /api/salud",
      catalogos: "GET /api/catalogos",
      "HU-1 cuenta y acceso": "/api/auth (registro, login, me, password, recuperar, restablecer, logout)",
      "HU-2 perfil del estudiante": "/api/estudiantes/me (+ /habilidades, /experiencias)",
      "HU-3 empresa y convocatorias": "/api/empresas/me, /api/convocatorias",
      "HU-4 catálogo": "/api/catalogo, /api/guardadas",
      "HU-5 postulaciones": "/api/postulaciones, /api/convocatorias/:id/postulaciones",
    },
  });
});

router.get("/salud", (req, res) => res.json({ estado: "ok", hora: new Date().toISOString() }));

// Opciones para los <select> y etiquetas del front (nada estático en el front).
router.get("/catalogos", (req, res) => {
  res.json({
    carreras: aOpciones(CARRERAS),
    ciclos: { min: CICLO_MIN, max: CICLO_MAX },
    sectores: SECTORES,
    tamanos: TAMANOS,
    distritos: DISTRITOS,
    modalidades: aOpciones(MODALIDADES),
    jornadas: aOpciones(JORNADAS),
    niveles: aOpciones(NIVELES),
    estadosConvocatoria: aOpciones(ESTADOS_CONVOCATORIA),
    estadosPostulacion: aOpciones(ESTADOS_POSTULACION),
  });
});

router.use("/auth", authRoutes); //                    HU-1 · Diego
router.use("/estudiantes", estudianteRoutes); //       HU-2 · Naomi
router.use("/empresas", empresaRoutes); //             HU-3 · Andrea
router.use("/convocatorias", convocatoriaRoutes); //   HU-3 · Andrea
router.use("/catalogo", catalogoRoutes); //            HU-4 · Ricardo
router.use("/guardadas", guardadaRoutes); //           HU-4 · Ricardo
router.use(postulacionRoutes); //                      HU-5 · Micaela (/postulaciones y /convocatorias/:id/postulaciones)

export default router;
