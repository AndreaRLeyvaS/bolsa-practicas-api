import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { autenticar } from "../middlewares/autenticar.js";

const router = Router();

// Públicas
router.post("/registro/estudiante", auth.registrarEstudiante);
router.post("/registro/empresa", auth.registrarEmpresa);
router.post("/login", auth.login);
router.post("/recuperar", auth.solicitarRecuperacion);
router.post("/restablecer", auth.restablecerPassword);

// Requieren sesión
router.get("/me", autenticar, auth.me);
router.put("/password", autenticar, auth.cambiarPassword);
router.post("/logout", autenticar, auth.logout);

export default router;
