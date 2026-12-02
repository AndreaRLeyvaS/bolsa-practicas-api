-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ESTUDIANTE', 'EMPRESA', 'ADMIN');
CREATE TYPE "NivelHabilidad" AS ENUM ('BASICO', 'INTERMEDIO', 'AVANZADO');
CREATE TYPE "EstadoConvocatoria" AS ENUM ('BORRADOR', 'PUBLICADA', 'CERRADA');
CREATE TYPE "Modalidad" AS ENUM ('PRESENCIAL', 'HIBRIDO', 'REMOTO');
CREATE TYPE "Jornada" AS ENUM ('MEDIO_TIEMPO', 'TIEMPO_COMPLETO');
CREATE TYPE "EstadoPostulacion" AS ENUM ('RECIBIDA', 'EN_REVISION', 'ACEPTADA', 'DESCARTADA', 'RETIRADA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" SERIAL NOT NULL,
    "correo" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "bloqueado" BOOLEAN NOT NULL DEFAULT false,
    "intentos_fallidos" INTEGER NOT NULL DEFAULT 0,
    "bloqueo_temporal_hasta" TIMESTAMPTZ(6),
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "estudiantes" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "carrera" TEXT NOT NULL,
    "ciclo" INTEGER NOT NULL,
    "telefono" TEXT,
    "distrito" TEXT,
    "foto_url" TEXT,
    "resumen" TEXT,
    "linkedin" TEXT,
    "github" TEXT,
    "portafolio" TEXT,
    CONSTRAINT "estudiantes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "empresas" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "razon_social" TEXT NOT NULL,
    "ruc" CHAR(11) NOT NULL,
    "sector" TEXT NOT NULL,
    "tamano" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "descripcion" TEXT,
    "sitio_web" TEXT,
    "logo_url" TEXT,
    "distrito" TEXT,
    CONSTRAINT "empresas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tokens_recuperacion" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expira_en" TIMESTAMPTZ(6) NOT NULL,
    "usado_en" TIMESTAMPTZ(6),
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tokens_recuperacion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "habilidades" (
    "id" SERIAL NOT NULL,
    "estudiante_id" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "nivel" "NivelHabilidad" NOT NULL,
    CONSTRAINT "habilidades_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "experiencias" (
    "id" SERIAL NOT NULL,
    "estudiante_id" INTEGER NOT NULL,
    "cargo" TEXT NOT NULL,
    "organizacion" TEXT NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE,
    "descripcion" TEXT,
    CONSTRAINT "experiencias_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "convocatorias" (
    "id" SERIAL NOT NULL,
    "empresa_id" INTEGER NOT NULL,
    "puesto" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "funciones" TEXT NOT NULL,
    "carreras" TEXT[] NOT NULL,
    "ciclo_minimo" INTEGER NOT NULL,
    "habilidades" TEXT[] NOT NULL,
    "modalidad" "Modalidad" NOT NULL,
    "jornada" "Jornada" NOT NULL,
    "distrito" TEXT NOT NULL,
    "subvencion" INTEGER NOT NULL,
    "duracion_meses" INTEGER NOT NULL,
    "vacantes" INTEGER NOT NULL,
    "fecha_cierre" DATE NOT NULL,
    "estado" "EstadoConvocatoria" NOT NULL DEFAULT 'BORRADOR',
    "publicada_en" TIMESTAMPTZ(6),
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "convocatorias_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "convocatorias_guardadas" (
    "id" SERIAL NOT NULL,
    "estudiante_id" INTEGER NOT NULL,
    "convocatoria_id" INTEGER NOT NULL,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "convocatorias_guardadas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "postulaciones" (
    "id" SERIAL NOT NULL,
    "estudiante_id" INTEGER NOT NULL,
    "convocatoria_id" INTEGER NOT NULL,
    "mensaje" TEXT,
    "estado" "EstadoPostulacion" NOT NULL DEFAULT 'RECIBIDA',
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "postulaciones_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "historial_estados" (
    "id" SERIAL NOT NULL,
    "postulacion_id" INTEGER NOT NULL,
    "estado_anterior" "EstadoPostulacion",
    "estado_nuevo" "EstadoPostulacion" NOT NULL,
    "comentario" TEXT,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "historial_estados_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notas_internas" (
    "id" SERIAL NOT NULL,
    "postulacion_id" INTEGER NOT NULL,
    "empresa_id" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notas_internas_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");
CREATE UNIQUE INDEX "estudiantes_usuario_id_key" ON "estudiantes"("usuario_id");
CREATE UNIQUE INDEX "empresas_usuario_id_key" ON "empresas"("usuario_id");
CREATE UNIQUE INDEX "empresas_ruc_key" ON "empresas"("ruc");
CREATE UNIQUE INDEX "tokens_recuperacion_token_hash_key" ON "tokens_recuperacion"("token_hash");
CREATE UNIQUE INDEX "habilidades_estudiante_id_nombre_key" ON "habilidades"("estudiante_id", "nombre");
CREATE INDEX "convocatorias_estado_fecha_cierre_idx" ON "convocatorias"("estado", "fecha_cierre");
CREATE UNIQUE INDEX "convocatorias_guardadas_estudiante_id_convocatoria_id_key" ON "convocatorias_guardadas"("estudiante_id", "convocatoria_id");
CREATE UNIQUE INDEX "postulaciones_estudiante_id_convocatoria_id_key" ON "postulaciones"("estudiante_id", "convocatoria_id");

ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "empresas" ADD CONSTRAINT "empresas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tokens_recuperacion" ADD CONSTRAINT "tokens_recuperacion_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "habilidades" ADD CONSTRAINT "habilidades_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "experiencias" ADD CONSTRAINT "experiencias_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "convocatorias" ADD CONSTRAINT "convocatorias_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "convocatorias_guardadas" ADD CONSTRAINT "convocatorias_guardadas_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "convocatorias_guardadas" ADD CONSTRAINT "convocatorias_guardadas_convocatoria_id_fkey" FOREIGN KEY ("convocatoria_id") REFERENCES "convocatorias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "postulaciones" ADD CONSTRAINT "postulaciones_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "postulaciones" ADD CONSTRAINT "postulaciones_convocatoria_id_fkey" FOREIGN KEY ("convocatoria_id") REFERENCES "convocatorias"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "historial_estados" ADD CONSTRAINT "historial_estados_postulacion_id_fkey" FOREIGN KEY ("postulacion_id") REFERENCES "postulaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notas_internas" ADD CONSTRAINT "notas_internas_postulacion_id_fkey" FOREIGN KEY ("postulacion_id") REFERENCES "postulaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notas_internas" ADD CONSTRAINT "notas_internas_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
