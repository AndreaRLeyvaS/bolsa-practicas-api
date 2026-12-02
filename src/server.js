import app from "./app.js";
import { env } from "./config/env.js";

// En Express 5, si el puerto está ocupado el error llega a este callback.
app.listen(env.puerto, (error) => {
  if (error) {
    console.error(`No se pudo iniciar la API en el puerto ${env.puerto}: ${error.message}`);
    console.error("¿Hay otra API prendida? Ciérrala o cambia PORT en el archivo .env");
    process.exit(1);
  }
  console.log(`API escuchando en http://localhost:${env.puerto}/api`);
});
