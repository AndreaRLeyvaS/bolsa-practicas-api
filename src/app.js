import express from "express";
import cors from "cors";
import { env, normalizarOrigen } from "./config/env.js";
import rutas from "./routes/index.js";
import { manejoErrores, rutaNoEncontrada } from "./middlewares/manejoErrores.js";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      // Sin origin = Postman, REST Client o curl: se permite.
      // Si el origen no está en CORS_ORIGINS, el navegador bloqueará la respuesta.
      callback(null, !origin || env.corsOrigins.includes(normalizarOrigen(origin)));
    },
  }),
);
app.use(express.json());

// La raíz solo orienta: la API vive en /api
app.get("/", (req, res) => res.json({ api: "Bolsa de Prácticas", indice: "/api", salud: "/api/salud" }));
app.use("/api", rutas);

app.use(rutaNoEncontrada);
app.use(manejoErrores);

export default app;
