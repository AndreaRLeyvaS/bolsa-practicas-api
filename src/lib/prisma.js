// Conexión única a la base de datos (equivale al "database.js" de la rúbrica).
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  // Neon puede tardar en reactivar una base gratuita. El valor por defecto
  // resulta corto y terminaba convirtiendo el primer registro en un 500.
  connectionTimeoutMillis: 30_000,
});

export const prisma = new PrismaClient({ adapter });
