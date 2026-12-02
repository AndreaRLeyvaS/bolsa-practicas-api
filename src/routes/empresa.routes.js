// HU-3 · Rutas de empresa (/api/empresas) y convocatorias (/api/convocatorias)
import { Router } from "express";
import * as c from "../controllers/empresa.controller.js";
import { autenticar, autorizar } from "../middlewares/autenticar.js";

const soloEmpresa = [autenticar, autorizar("EMPRESA")];

export const empresaRoutes = Router();
empresaRoutes.get("/me", soloEmpresa, c.miEmpresa);
empresaRoutes.put("/me", soloEmpresa, c.actualizarMiEmpresa);
empresaRoutes.get("/me/convocatorias", soloEmpresa, c.misConvocatorias); // ?estado=&q=
empresaRoutes.get("/:id", c.fichaPublica); // pública

export const convocatoriaRoutes = Router();
convocatoriaRoutes.post("/", soloEmpresa, c.crearConvocatoria);
convocatoriaRoutes.get("/:id", soloEmpresa, c.obtenerConvocatoria);
convocatoriaRoutes.put("/:id", soloEmpresa, c.actualizarConvocatoria);
convocatoriaRoutes.delete("/:id", soloEmpresa, c.eliminarConvocatoria);
convocatoriaRoutes.patch("/:id/estado", soloEmpresa, c.cambiarEstado);
convocatoriaRoutes.post("/:id/duplicar", soloEmpresa, c.duplicarConvocatoria);
