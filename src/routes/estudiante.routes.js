// HU-2 · Rutas del perfil del estudiante. Montadas en /api/estudiantes
import { Router } from "express";
import * as c from "../controllers/estudiante.controller.js";
import { autenticar, autorizar } from "../middlewares/autenticar.js";

const router = Router();
const soloEstudiante = [autenticar, autorizar("ESTUDIANTE")];

router.get("/me", soloEstudiante, c.miPerfil);
router.put("/me", soloEstudiante, c.actualizarMiPerfil);

router.post("/me/habilidades", soloEstudiante, c.crearHabilidad);
router.put("/me/habilidades/:id", soloEstudiante, c.actualizarHabilidad);
router.delete("/me/habilidades/:id", soloEstudiante, c.eliminarHabilidad);

router.post("/me/experiencias", soloEstudiante, c.crearExperiencia);
router.put("/me/experiencias/:id", soloEstudiante, c.actualizarExperiencia);
router.delete("/me/experiencias/:id", soloEstudiante, c.eliminarExperiencia);

// Vista pública del perfil (la ve la empresa)
router.get("/:id", autenticar, c.perfilPublico);

export default router;
