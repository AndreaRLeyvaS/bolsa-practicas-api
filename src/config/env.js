import "dotenv/config";

function requerida(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre}. Revisa tu archivo .env`);
  }
  return valor;
}

export function normalizarOrigen(origen) {
  return origen.trim().replace(/\/+$/, "").toLowerCase();
}

export const env = {
  puerto: Number(process.env.PORT ?? 3000),
  databaseUrl: requerida("DATABASE_URL"),
  jwtSecret: requerida("JWT_SECRET"),
  jwtExpira: process.env.JWT_EXPIRA ?? "8h",
  // Orígenes del front que pueden llamar a la API, separados por comas.
  // Se normalizan (sin "/" final y en minúsculas) para evitar errores de tipeo:
  // "https://Usuario.github.io/" funciona igual que "https://usuario.github.io".
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map(normalizarOrigen)
    .filter(Boolean),
  simularCorreo: process.env.SIMULAR_CORREO === "true",
};
