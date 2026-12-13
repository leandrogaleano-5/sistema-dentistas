import "server-only";
import { db } from "./db";

export async function opcionesObrasSociales() {
  return db.obraSocial.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });
}

export async function opcionesProfesionales(consultorioId: string) {
  const ps = await db.profesional.findMany({ where: { consultorioId, activo: true }, orderBy: { apellido: "asc" } });
  return ps.map((p) => ({ id: p.id, nombre: `${p.nombre} ${p.apellido}`, color: p.colorAgenda }));
}

export async function opcionesBoxes(consultorioId: string) {
  return db.box.findMany({ where: { consultorioId, activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });
}

export async function opcionesServicios(consultorioId: string) {
  const ss = await db.servicio.findMany({ where: { consultorioId, activo: true }, orderBy: [{ categoria: "asc" }, { nombre: "asc" }] });
  return ss.map((s) => ({ id: s.id, nombre: s.nombre, duracionMin: s.duracionMin, precio: Number(s.precioParticular), requierePieza: s.requierePieza, categoria: s.categoria }));
}

/** Saldo del paciente: prestaciones a su cargo menos pagos no anulados. */
export async function saldoPaciente(pacienteId: string) {
  const [deuda, pagos] = await Promise.all([
    db.prestacionRealizada.aggregate({ where: { atencion: { pacienteId } }, _sum: { aCargoPaciente: true } }),
    db.pago.aggregate({ where: { pacienteId, anulado: false }, _sum: { monto: true } }),
  ]);
  const totalPrestaciones = Number(deuda._sum.aCargoPaciente ?? 0);
  const totalPagado = Number(pagos._sum.monto ?? 0);
  return { totalPrestaciones, totalPagado, saldo: totalPrestaciones - totalPagado };
}

/** Caja abierta del consultorio, si hay. */
export async function cajaAbierta(consultorioId: string) {
  return db.cajaSesion.findFirst({ where: { consultorioId, cerradaEn: null } });
}

/** Turnos del paciente (hasta mañana) que todavía no tienen atención registrada. */
export async function turnosSinAtencion(pacienteId: string) {
  return db.turno.findMany({
    where: { pacienteId, atencion: null, estado: { notIn: ["cancelado", "ausente", "atendido"] }, inicio: { lte: new Date(Date.now() + 86400000) } },
    orderBy: { inicio: "desc" },
    take: 5,
    include: { servicio: true },
  });
}
