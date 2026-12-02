// HU-5 · Rutas de postulaciones. Montadas en /api
import { Router } from "express";
import * as c from "../controllers/postulacion.controller.js";
import { autenticar, autorizar } from "../middlewares/autenticar.js";

const router = Router();
const soloEstudiante = [autenticar, autorizar("ESTUDIANTE")];
const soloEmpresa = [autenticar, autorizar("EMPRESA")];

// Estudiante
router.get("/postulaciones/previa/:convocatoriaId", soloEstudiante, c.previa);
router.post("/postulaciones", soloEstudiante, c.postular);
router.get("/postulaciones/mias", soloEstudiante, c.mias); // ?estado=
router.patch("/postulaciones/:id/retirar", soloEstudiante, c.retirar);

// Empresa
router.get("/convocatorias/:id/postulaciones", soloEmpresa, c.bandeja); // ?estado=&q=&orden=
router.patch("/postulaciones/estado", soloEmpresa, c.cambiarEstadoLote); // { ids, estado }
router.patch("/postulaciones/:id/estado", soloEmpresa, c.cambiarEstado);
router.post("/postulaciones/:id/notas", soloEmpresa, c.agregarNota);

// Ambos (cada uno ve lo suyo)
router.get("/postulaciones/:id", autenticar, autorizar("ESTUDIANTE", "EMPRESA"), c.detalle);

export default router;
