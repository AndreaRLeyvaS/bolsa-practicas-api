// HU-4 · Rutas del catálogo (/api/catalogo) y de guardadas (/api/guardadas)
import { Router } from "express";
import * as c from "../controllers/catalogo.controller.js";
import { autenticar, autorizar, autenticacionOpcional } from "../middlewares/autenticar.js";

export const catalogoRoutes = Router();
catalogoRoutes.get("/", autenticacionOpcional, c.buscar); // visitantes también
catalogoRoutes.get("/resumen", c.resumen);
catalogoRoutes.get("/:id", autenticacionOpcional, c.detalle);

const soloEstudiante = [autenticar, autorizar("ESTUDIANTE")];
export const guardadaRoutes = Router();
guardadaRoutes.get("/", soloEstudiante, c.listarGuardadas);
guardadaRoutes.put("/:convocatoriaId", soloEstudiante, c.guardar);
guardadaRoutes.delete("/:convocatoriaId", soloEstudiante, c.quitar);
