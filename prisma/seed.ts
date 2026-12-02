// Seeder: carga prisma/datos-semilla.json (el JSON semilla del grupo).
// Uso: npx prisma db seed
// Se puede correr varias veces: lo que ya existe no se duplica.
import fs from "node:fs";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma.js";

const datos = JSON.parse(fs.readFileSync(new URL("./datos-semilla.json", import.meta.url), "utf8"));
const DIA = 86_400_000;

// Hoy en Lima, a medianoche UTC (igual que src/utils/fechas.js)
const hoyIso = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
const hoy = new Date(`${hoyIso}T00:00:00Z`);
const enDias = (n: number) => new Date(hoy.getTime() + n * DIA);
const haceDias = (n: number) => new Date(Date.now() - n * DIA);
const mes = (yyyyMm: string | null) => (yyyyMm ? new Date(`${yyyyMm}-01T00:00:00Z`) : null);

async function main() {
  const clave = await bcrypt.hash("Clave1234", 10);

  // ── HU-1 · Cuentas ──
  await prisma.usuario.upsert({
    where: { correo: datos.admin.correo },
    update: {},
    create: { correo: datos.admin.correo, passwordHash: await bcrypt.hash("Admin1234", 10), rol: "ADMIN" },
  });

  const b = datos.estudianteBloqueado;
  await prisma.usuario.upsert({
    where: { correo: b.correo },
    update: {},
    create: {
      correo: b.correo, passwordHash: clave, rol: "ESTUDIANTE", bloqueado: true,
      estudiante: { create: { nombres: b.nombres, apellidos: b.apellidos, carrera: b.carrera, ciclo: b.ciclo } },
    },
  });

  // ── HU-1 + HU-3 · Empresas ──
  const empresas: Record<string, number> = {};
  for (const e of datos.empresas) {
    const perfil = {
      razonSocial: e.razonSocial, ruc: e.ruc, sector: e.sector, tamano: e.tamano, telefono: e.telefono,
      distrito: e.distrito, sitioWeb: e.sitioWeb, descripcion: e.descripcion,
    };
    const u = await prisma.usuario.upsert({
      where: { correo: e.correo },
      update: {},
      create: { correo: e.correo, passwordHash: clave, rol: "EMPRESA", empresa: { create: perfil } },
      include: { empresa: true },
    });
    // Si la cuenta ya existía (p. ej. del seed de la HU-1), se completa su perfil
    if (!u.empresa.descripcion && e.descripcion) {
      await prisma.empresa.update({ where: { id: u.empresa.id }, data: { descripcion: e.descripcion, distrito: e.distrito, sitioWeb: e.sitioWeb } });
    }
    empresas[e.clave] = u.empresa.id;
  }

  // ── HU-1 + HU-2 · Estudiantes con habilidades y experiencias ──
  const estudiantes: Record<string, number> = {};
  for (const e of datos.estudiantes) {
    const perfil = {
      nombres: e.nombres, apellidos: e.apellidos, carrera: e.carrera, ciclo: e.ciclo, telefono: e.telefono,
      distrito: e.distrito, fotoUrl: e.fotoUrl, resumen: e.resumen, linkedin: e.linkedin, github: e.github, portafolio: e.portafolio,
    };
    const u = await prisma.usuario.upsert({
      where: { correo: e.correo },
      update: {},
      create: { correo: e.correo, passwordHash: clave, rol: "ESTUDIANTE", estudiante: { create: perfil } },
      include: { estudiante: true },
    });
    const id = u.estudiante.id;
    estudiantes[e.clave] = id;
    if (!u.estudiante.resumen && e.resumen) await prisma.estudiante.update({ where: { id }, data: perfil });

    for (const h of e.habilidades) {
      await prisma.habilidad.upsert({
        where: { estudianteId_nombre: { estudianteId: id, nombre: h.nombre } },
        update: {},
        create: { estudianteId: id, nombre: h.nombre, nivel: h.nivel },
      });
    }
    if ((await prisma.experiencia.count({ where: { estudianteId: id } })) === 0) {
      for (const x of e.experiencias) {
        await prisma.experiencia.create({
          data: { estudianteId: id, cargo: x.cargo, organizacion: x.organizacion, fechaInicio: mes(x.inicio), fechaFin: mes(x.fin), descripcion: x.descripcion },
        });
      }
    }
  }

  // ── HU-3 · Convocatorias (solo si la empresa todavía no tiene ninguna) ──
  const convocatorias: Record<string, number> = {};
  for (const c of datos.convocatorias) {
    const empresaId = empresas[c.empresa];
    let existente = await prisma.convocatoria.findFirst({ where: { empresaId, puesto: c.puesto } });
    if (!existente) {
      existente = await prisma.convocatoria.create({
        data: {
          empresaId, puesto: c.puesto, descripcion: c.descripcion, funciones: c.funciones.join("\n"),
          carreras: c.carreras, cicloMinimo: c.cicloMinimo, habilidades: c.habilidades, modalidad: c.modalidad,
          jornada: c.jornada, distrito: c.distrito, subvencion: c.subvencion, duracionMeses: c.duracionMeses,
          vacantes: c.vacantes, fechaCierre: enDias(c.diasParaCierre), estado: c.estado,
          publicadaEn: c.publicadaHaceDias === null ? null : haceDias(c.publicadaHaceDias),
        },
      });
    }
    convocatorias[c.clave] = existente.id;
  }

  // ── HU-5 · Postulaciones con su historial y notas internas ──
  for (const p of datos.postulaciones) {
    const estudianteId = estudiantes[p.estudiante];
    const convocatoriaId = convocatorias[p.convocatoria];
    const ya = await prisma.postulacion.findUnique({ where: { estudianteId_convocatoriaId: { estudianteId, convocatoriaId } } });
    if (ya) continue;

    const historial = p.estados.map((estado: string, i: number) => ({
      estadoAnterior: i === 0 ? null : p.estados[i - 1],
      estadoNuevo: estado,
      comentario: i === 0 ? "Postulación enviada" : null,
      creadoEn: haceDias(p.haceDias - i * 2),
    }));
    const empresaId = (await prisma.convocatoria.findUnique({ where: { id: convocatoriaId } }))!.empresaId;
    await prisma.postulacion.create({
      data: {
        estudianteId, convocatoriaId, mensaje: p.mensaje, estado: p.estados.at(-1), creadoEn: haceDias(p.haceDias),
        // "Actualizada" = fecha del último cambio de estado (si no, saldría la fecha del seed)
        actualizadoEn: historial.at(-1)!.creadoEn,
        historial: { create: historial },
        ...(p.nota ? { notas: { create: { empresaId, texto: p.nota } } } : {}),
      },
    });
  }

  // ── HU-4 · Guardadas ──
  for (const g of datos.guardadas) {
    const estudianteId = estudiantes[g.estudiante];
    const convocatoriaId = convocatorias[g.convocatoria];
    await prisma.convocatoriaGuardada.upsert({
      where: { estudianteId_convocatoriaId: { estudianteId, convocatoriaId } },
      update: {},
      create: { estudianteId, convocatoriaId },
    });
  }

  console.log(
    `Seed aplicado: ${datos.empresas.length} empresas, ${datos.estudiantes.length + 1} estudiantes, ` +
      `${datos.convocatorias.length} convocatorias, ${datos.postulaciones.length} postulaciones.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
