// Datos iniciales para probar: npm run db:seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const OBRAS_SOCIALES: [string, "obra_social" | "prepaga"][] = [
  ["OSDE", "prepaga"], ["Swiss Medical", "prepaga"], ["Galeno", "prepaga"], ["Medifé", "prepaga"],
  ["IOMA", "obra_social"], ["PAMI", "obra_social"], ["OSECAC", "obra_social"], ["Sancor Salud", "prepaga"],
];

// Precios de ejemplo: el consultorio los ajusta en Servicios.
const SERVICIOS: { nombre: string; categoria: string; duracionMin: number; precio: number; pieza?: boolean }[] = [
  { nombre: "Consulta y diagnóstico", categoria: "Diagnóstico", duracionMin: 30, precio: 25000 },
  { nombre: "Radiografía periapical", categoria: "Diagnóstico", duracionMin: 15, precio: 12000, pieza: true },
  { nombre: "Limpieza y profilaxis", categoria: "Prevención", duracionMin: 45, precio: 40000 },
  { nombre: "Aplicación de flúor", categoria: "Prevención", duracionMin: 15, precio: 15000 },
  { nombre: "Sellador de fosas y fisuras", categoria: "Prevención", duracionMin: 20, precio: 18000, pieza: true },
  { nombre: "Restauración con resina", categoria: "Operatoria", duracionMin: 45, precio: 55000, pieza: true },
  { nombre: "Tratamiento de conducto unirradicular", categoria: "Endodoncia", duracionMin: 60, precio: 150000, pieza: true },
  { nombre: "Tratamiento de conducto multirradicular", categoria: "Endodoncia", duracionMin: 90, precio: 220000, pieza: true },
  { nombre: "Extracción simple", categoria: "Cirugía", duracionMin: 30, precio: 50000, pieza: true },
  { nombre: "Extracción de muela de juicio", categoria: "Cirugía", duracionMin: 60, precio: 120000, pieza: true },
  { nombre: "Raspaje y alisado radicular (por cuadrante)", categoria: "Periodoncia", duracionMin: 45, precio: 60000 },
  { nombre: "Corona de porcelana", categoria: "Prótesis", duracionMin: 60, precio: 380000, pieza: true },
  { nombre: "Blanqueamiento", categoria: "Estética", duracionMin: 60, precio: 180000 },
  { nombre: "Control de ortodoncia", categoria: "Ortodoncia", duracionMin: 20, precio: 35000 },
];

async function main() {
  if (await db.consultorio.count()) {
    console.log("La base ya tiene datos; no se carga el seed.");
    return;
  }
  const c = await db.consultorio.create({ data: { nombre: "Consultorio Odontológico", telefono: "", email: "" } });
  const pass = await bcrypt.hash(process.env.SEED_PASSWORD ?? "cambiar123", 10);

  await db.usuario.create({ data: { consultorioId: c.id, email: "admin@consultorio.local", passwordHash: pass, nombre: "Administración", rol: "admin" } });
  await db.usuario.create({ data: { consultorioId: c.id, email: "recepcion@consultorio.local", passwordHash: pass, nombre: "Recepción", rol: "recepcion" } });
  const [box1, box2] = await Promise.all([
    db.box.create({ data: { consultorioId: c.id, nombre: "Box 1" } }),
    db.box.create({ data: { consultorioId: c.id, nombre: "Box 2" } }),
  ]);
  const dra = await db.usuario.create({
    data: {
      consultorioId: c.id, email: "dra.perez@consultorio.local", passwordHash: pass, nombre: "Laura Pérez", rol: "profesional",
      profesional: { create: { consultorioId: c.id, nombre: "Laura", apellido: "Pérez", matricula: "MP 12345", especialidad: "General", colorAgenda: "#0d9488" } },
    },
    include: { profesional: true },
  });
  const dr = await db.usuario.create({
    data: {
      consultorioId: c.id, email: "dr.gomez@consultorio.local", passwordHash: pass, nombre: "Martín Gómez", rol: "profesional",
      profesional: { create: { consultorioId: c.id, nombre: "Martín", apellido: "Gómez", matricula: "MP 67890", especialidad: "Endodoncia", colorAgenda: "#7c3aed" } },
    },
    include: { profesional: true },
  });
  for (const dia of [1, 2, 3, 4, 5]) {
    await db.horarioProfesional.create({ data: { profesionalId: dra.profesional!.id, boxId: box1.id, diaSemana: dia, horaDesde: "09:00", horaHasta: "13:00" } });
    await db.horarioProfesional.create({ data: { profesionalId: dr.profesional!.id, boxId: dia % 2 ? box2.id : box1.id, diaSemana: dia, horaDesde: "14:00", horaHasta: "19:00" } });
  }
  const obras = [];
  for (const [nombre, tipo] of OBRAS_SOCIALES) obras.push(await db.obraSocial.create({ data: { nombre, tipo } }));
  for (const s of SERVICIOS) {
    const srv = await db.servicio.create({
      data: { consultorioId: c.id, nombre: s.nombre, categoria: s.categoria, duracionMin: s.duracionMin, precioParticular: s.precio, requierePieza: s.pieza ?? false },
    });
    // Ejemplo de cobertura: OSDE cubre 80% de consulta y limpieza
    if (["Consulta y diagnóstico", "Limpieza y profilaxis"].includes(s.nombre)) {
      await db.servicioCobertura.create({ data: { servicioId: srv.id, obraSocialId: obras[0].id, montoCubierto: s.precio * 0.8, copago: s.precio * 0.2 } });
    }
  }
  console.log("Seed cargado. Usuarios: admin@, recepcion@, dra.perez@, dr.gomez@ (dominio consultorio.local). Contraseña: SEED_PASSWORD o 'cambiar123'.");
}

main().finally(() => db.$disconnect());
