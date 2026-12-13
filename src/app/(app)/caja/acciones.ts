"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario, ROLES_CAJA } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { errorAmigable, montoPesos, opcional, validar } from "@/lib/acciones";
import { cajaAbierta } from "@/lib/consultas";
import type { EstadoAccion } from "@/components/form-accion";

export async function abrirCaja(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(ROLES_CAJA);
  const v = validar(z.object({ saldoInicial: montoPesos }), formData);
  if ("error" in v) return v;
  try {
    const c = await db.cajaSesion.create({ data: { consultorioId: u.consultorioId, abiertaPorId: u.usuarioId, saldoInicial: v.datos.saldoInicial } });
    await auditar(u.usuarioId, "caja_sesion", c.id, "crear", v.datos);
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/caja");
  return { ok: "Caja abierta." };
}

const esquemaMovimiento = z.object({
  tipo: z.enum(["ingreso", "egreso"]),
  concepto: z.string({ message: "es obligatorio" }).min(1),
  categoria: opcional,
  monto: z.coerce.number({ message: "tiene que ser un número" }).positive("tiene que ser mayor a cero"),
  medio: z.enum(["efectivo", "debito", "credito", "transferencia", "mercado_pago", "obra_social", "otro"]),
});

export async function registrarMovimiento(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(ROLES_CAJA);
  const v = validar(esquemaMovimiento, formData);
  if ("error" in v) return v;
  const caja = await cajaAbierta(u.consultorioId);
  if (!caja) return { error: "No hay caja abierta." };
  try {
    const m = await db.movimientoCaja.create({ data: { ...v.datos, categoria: v.datos.categoria ?? null, cajaSesionId: caja.id, registradoPorId: u.usuarioId } });
    await auditar(u.usuarioId, "movimiento_caja", m.id, "crear", v.datos);
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/caja");
  return { ok: v.datos.tipo === "egreso" ? "Gasto registrado." : "Ingreso registrado." };
}

export async function anularMovimiento(id: string) {
  const u = await requerirUsuario(["admin"]);
  const m = await db.movimientoCaja.findFirstOrThrow({ where: { id, cajaSesion: { consultorioId: u.consultorioId, cerradaEn: null } } });
  await db.$transaction(async (tx) => {
    await tx.movimientoCaja.update({ where: { id }, data: { anulado: true } });
    if (m.pagoId) await tx.pago.update({ where: { id: m.pagoId }, data: { anulado: true } });
  });
  await auditar(u.usuarioId, "movimiento_caja", id, "anular");
  revalidatePath("/caja");
}

export async function cerrarCaja(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(ROLES_CAJA);
  const v = validar(z.object({ efectivoContado: montoPesos, observaciones: opcional }), formData);
  if ("error" in v) return v;
  const caja = await cajaAbierta(u.consultorioId);
  if (!caja) return { error: "No hay caja abierta." };
  try {
    await db.cajaSesion.update({
      where: { id: caja.id },
      data: { cerradaEn: new Date(), cerradaPorId: u.usuarioId, efectivoContado: v.datos.efectivoContado, observaciones: v.datos.observaciones ?? null },
    });
    await auditar(u.usuarioId, "caja_sesion", caja.id, "editar", { cierre: v.datos });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/caja");
  return { ok: "Caja cerrada." };
}
