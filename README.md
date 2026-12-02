# API · Bolsa de Prácticas (Programación Web 2026-2)

Node.js + Express 5 + Prisma 7 + PostgreSQL. Arquitectura por capas:

```
petición → routes → controllers → (validators) → services → repositories → Prisma → PostgreSQL
```

| Carpeta | Responsabilidad |
|---|---|
| `src/routes` | Ruta + verbo HTTP → controlador. Aplica middlewares (`autenticar`, `autorizar`). |
| `src/controllers` | Lee `req`, valida, llama al servicio y responde con el código HTTP. **Sin acceso a datos.** |
| `src/validators` | Validaciones del servidor (se repiten aunque el front ya valide). |
| `src/services` | Reglas de negocio (hash de contraseñas, bloqueo por intentos, tokens). |
| `src/repositories` | Único lugar donde se usa Prisma. `RepositoryBase` + un repositorio por entidad. |
| `src/lib/prisma.js` | Conexión a la BD (el "database.js"). |
| `src/middlewares` | Autenticación JWT, autorización por rol y manejo de errores. |
| `prisma/` | Esquema, migraciones y seeder. |
| `requests/` | Pruebas con REST Client (Huachao Mao): un archivo `.http` por historia. |

## Correr en local

```bash
cp .env.example .env            # y completar
docker compose up -d            # PostgreSQL 18 en el puerto 5433 (no choca con un PostgreSQL instalado)
npm install
npx prisma migrate dev --name inicial   # crea prisma/migrations (súbanla al repo)
npx prisma generate
npx prisma db seed
npm run dev                     # nodemon + tsx → http://localhost:3000/api
```

El seed lee `prisma/datos-semilla.json` (el JSON semilla del grupo): 8 empresas, 11 estudiantes,
24 convocatorias en los tres estados y 21 postulaciones en todos los estados. Las fechas son relativas
a hoy, así que siempre hay convocatorias vigentes y por vencer.

Cuentas (contraseña `Clave1234`): `mariana.quispe@aloe.ulima.edu.pe` (estudiante con perfil completo),
`matias.herrera@aloe.ulima.edu.pe` (perfil vacío), `seleccion@andesperu.com.pe` y `practicas@bancomaritimo.pe`
(empresas), `bloqueado@aloe.ulima.edu.pe` (bloqueada). Admin: `admin@practicalima.pe` / `Admin1234`.

## Endpoints

Todos bajo `/api`. "Sesión" indica el rol que exige el guardia `autorizar`.

### HU-1 · Cuenta y acceso (Diego)

| Verbo | Ruta | Sesión | Respuesta |
|---|---|---|---|
| POST | `/auth/registro/estudiante` | — | 201 `{token, usuario}` · 400 · 409 |
| POST | `/auth/registro/empresa` | — | 201 `{token, usuario}` · 400 · 409 |
| POST | `/auth/login` | — | 200 · 401 `{intentosRestantes}` · 403 bloqueada · 423 bloqueo temporal |
| GET | `/auth/me` | cualquiera | 200 |
| PUT | `/auth/password` | cualquiera | 204 · 400 |
| POST | `/auth/recuperar` · `/auth/restablecer` | — | 200 · 204 |
| POST | `/auth/logout` | cualquiera | 204 |
| GET | `/catalogos` | — | carreras, distritos, modalidades, estados… |

### HU-2 · Perfil del estudiante (Naomi)

| Verbo | Ruta | Sesión | Respuesta |
|---|---|---|---|
| GET | `/estudiantes/me` | ESTUDIANTE | 200 perfil + `completitud` |
| PUT | `/estudiantes/me` | ESTUDIANTE | 200 · 400 |
| POST / PUT / DELETE | `/estudiantes/me/habilidades[/:id]` | ESTUDIANTE | 201 · 200 · 204 · 409 repetida |
| POST / PUT / DELETE | `/estudiantes/me/experiencias[/:id]` | ESTUDIANTE | 201 · 200 · 204 |
| GET | `/estudiantes/:id` | EMPRESA o el propio estudiante | 200 vista pública |

### HU-3 · Empresa y convocatorias (Andrea)

| Verbo | Ruta | Sesión | Respuesta |
|---|---|---|---|
| GET / PUT | `/empresas/me` | EMPRESA | 200 · 400 |
| GET | `/empresas/me/convocatorias?estado=&q=` | EMPRESA | 200 con `totalPostulaciones` |
| GET | `/empresas/:id` | — | 200 ficha pública + vigentes |
| POST | `/convocatorias` | EMPRESA | 201 (borrador, o publicada con `publicar: true`) |
| GET / PUT / DELETE | `/convocatorias/:id` | EMPRESA dueña | 200 · 409 si está cerrada / no es borrador |
| PATCH | `/convocatorias/:id/estado` | EMPRESA dueña | 200 · 409 transición inválida |
| POST | `/convocatorias/:id/duplicar` | EMPRESA dueña | 201 nuevo borrador |

Ciclo de vida: `BORRADOR → PUBLICADA → CERRADA`. Solo los borradores se eliminan.

### HU-4 · Catálogo (Ricardo)

| Verbo | Ruta | Sesión | Respuesta |
|---|---|---|---|
| GET | `/catalogo?q=&carreras=&modalidad=&jornada=&distritos=&subvencionMin=&orden=&pagina=&porPagina=` | opcional | 200 `{items, total, totalPaginas, facetas}` |
| GET | `/catalogo/:id` | opcional | 200 detalle (marca `guardada` y `postulacion`) |
| GET | `/catalogo/resumen` | — | 200 números de la página de inicio |
| GET | `/guardadas` | ESTUDIANTE | 200 |
| PUT / DELETE | `/guardadas/:convocatoriaId` | ESTUDIANTE | 204 |

### HU-5 · Postulaciones (Micaela)

| Verbo | Ruta | Sesión | Respuesta |
|---|---|---|---|
| GET | `/postulaciones/previa/:convocatoriaId` | ESTUDIANTE | 200 perfil que se enviará + advertencias |
| POST | `/postulaciones` | ESTUDIANTE | 201 · 400 no vigente · 409 ya postuló |
| GET | `/postulaciones/mias?estado=` | ESTUDIANTE | 200 `{items, conteo}` |
| PATCH | `/postulaciones/:id/retirar` | ESTUDIANTE dueño | 200 · 409 si ya fue resuelta |
| GET | `/postulaciones/:id` | estudiante dueño o empresa | 200 (notas internas solo para la empresa) |
| GET | `/convocatorias/:id/postulaciones?estado=&q=&orden=` | EMPRESA dueña | 200 bandeja |
| PATCH | `/postulaciones/:id/estado` · `/postulaciones/estado` (lote) | EMPRESA | 200 `{actualizadas, omitidas}` |
| POST | `/postulaciones/:id/notas` | EMPRESA | 201 |

Cada cambio de estado queda en `historial_estados` (trazabilidad).

Errores: `{ "error": "mensaje", "errores": { "campo": "mensaje" } }` para que el front marque cada campo.

## Proteger rutas de otras historias

```js
import { autenticar, autorizar } from "../middlewares/autenticar.js";
router.post("/", autenticar, autorizar("EMPRESA"), convocatoriaController.crear);
// req.usuario = { id, rol }
```

## Despliegue en Render

0. **Antes de subir el repo**, verifica que exista `prisma/migrations/` (la crea `npx prisma migrate dev`).
   Render crea las tablas con esas migraciones; si la carpeta no está en GitHub, la API arranca sin tablas.
1. Crear **Postgres** en Render (o Neon) y copiar la *External/Internal Database URL*.
2. Crear **Web Service** desde este repo:
   - Build command: `npm install && npx prisma generate && npx prisma migrate deploy`
   - Start command: `npm start`
   - Variables: `DATABASE_URL` (Internal URL), `JWT_SECRET` (una frase larga distinta a la del ejemplo),
     `JWT_EXPIRA` (`8h`), `CORS_ORIGINS` (`https://usuario.github.io`, sin la ruta del repo), `SIMULAR_CORREO` (`true`).
3. Una sola vez, desde tu máquina con la URL **externa** en `.env`: `npx prisma db seed`. Luego regresa tu `.env` a la URL local.
4. Prueba `https://TU-API.onrender.com/api/salud` y `https://TU-API.onrender.com/api` (índice de rutas).
