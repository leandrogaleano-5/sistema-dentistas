"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { errorAmigable, opcional, validar } from "@/lib/acciones";
import { diaSemana, instanteLocal, isoDia } from "@/lib/formato";
import type { EstadoAccion } from "@/components/form-accion";

const esquemaTurno = z.object({
  pacienteId: z.string().uuid({ message: "elegí un paciente" }),
  profesionalId: z.string().uuid({ message: "elegí un profesional" }),
  boxId: opcional,
  servicioId: opcional,
  dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "fecha inválida"),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "hora inválida"),
  duracionMin: z.coerce.number().int().min(5).max(480),
  origen: z.enum(["recepcion", "telefono", "whatsapp", "turnero_web"]).default("recepcion"),
  motivo: opcional,
  notas: opcional,
  esPrimeraVez: opcional,
});

/** Devuelve un motivo de rechazo si el horario cae en un bloqueo de agenda. */
async function chequearBloqueo(profesionalId: string, inicio: Date, fin: Date) {
  const bloqueo = await db.bloqueoAgenda.findFirst({
    where: { OR: [{ profesionalId }, { profesionalId: null }], desde: { lt: fin }, hasta: { gt: inicio } },
  });
  return bloqueo ? `La agenda está bloqueada en ese horario${bloqueo.motivo ? ` (${bloqueo.motivo})` : ""}.` : null;
}

/** Box asignado al profesional en su horario de ese día, si no se eligió uno. */
async function boxPorHorario(profesionalId: string, dia: string, hora: string) {
  const h = await db.horarioProfesional.findFirst({
    where: { profesionalId, diaSemana: diaSemana(dia), horaDesde: { lte: hora }, horaHasta: { gt: hora } },
  });
  return h?.boxId ?? null;
}

export async function crearTurno(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario();
  const v = validar(esquemaTurno, formData);
  if ("error" in v) return v;
  const d = v.datos;
  const inicio = instanteLocal(d.dia, d.hora);
  const fin = new Date(inicio.getTime() + d.duracionMin * 60000);
  const bloqueo = await chequearBloqueo(d.profesionalId, inicio, fin);
  if (bloqueo) return { error: bloqueo };
  try {
    const paciente = await db.paciente.findFirstOrThrow({ where: { id: d.pacienteId, consultorioId: u.consultorioId }, include: { _count: { select: { turnos: true } } } });
    const t = await db.turno.create({
      data: {
        consultorioId: u.consultorioId,
        pacienteId: paciente.id,
        profesionalId: d.profesionalId,
        boxId: d.boxId ?? (await boxPorHorario(d.profesionalId, d.dia, d.hora)),
        servicioId: d.servicioId ?? null,
        inicio,
        fin,
        origen: d.origen,
        motivo: d.motivo ?? null,
        notas: d.notas ?? null,
        esPrimeraVez: d.esPrimeraVez === "on" || paciente._count.turnos === 0,
        creadoPorId: u.usuarioId,
      },
    });
    await auditar(u.usuarioId, "turno", t.id, "crear");
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/agenda");
  redirect(`/agenda?dia=${d.dia}`);
}

const esquemaReprogramar = z.object({
  profesionalId: z.string().uuid(),
  boxId: opcional,
  dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z.string().regex(/^\d{2}:\d{2}$/),
  duracionMin: z.coerce.number().int().min(5).max(480),
  notas: opcional,
});

export async function reprogramarTurno(id: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario();
  const v = validar(esquemaReprogramar, formData);
  if ("error" in v) return v;
  const d = v.datos;
  const inicio = instanteLocal(d.dia, d.hora);
  const fin = new Date(inicio.getTime() + d.duracionMin * 60000);
  const bloqueo = await chequearBloqueo(d.profesionalId, inicio, fin);
  if (bloqueo) return { error: bloqueo };
  try {
    const previo = await db.turno.findFirstOrThrow({ where: { id, consultorioId: u.consultorioId } });
    await db.turno.update({
      where: { id },
      data: { profesionalId: d.profesionalId, boxId: d.boxId ?? null, inicio, fin, notas: d.notas ?? null, estado: "reservado", confirmadoEn: null, recordatorioEnviadoEn: null },
    });
    await auditar(u.usuarioId, "turno", id, "editar", { antes: { inicio: previo.inicio, profesionalId: previo.profesionalId }, despues: { inicio, profesionalId: d.profesionalId } });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/agenda");
  redirect(`/agenda?dia=${d.dia}`);
}

const TRANSICIONES: Record<string, string[]> = {
  reservado: ["confirmado", "en_sala", "ausente", "cancelado"],
  confirmado: ["en_sala", "ausente", "cancelado", "reservado"],
  en_sala: ["atendido", "confirmado"],
  atendido: [],
  ausente: ["reservado"],
  cancelado: ["reservado"],
};

export async function cambiarEstadoTurno(id: string, estado: "reservado" | "confirmado" | "en_sala" | "atendido" | "ausente" | "cancelado", formData: FormData) {
  const u = await requerirUsuario();
  const turno = await db.turno.findFirstOrThrow({ where: { id, consultorioId: u.consultorioId } });
  if (!TRANSICIONES[turno.estado].includes(estado)) return;
  const motivo = String(formData.get("motivo") ?? "").trim();
  await db.turno.update({
    where: { id },
    data: {
      estado,
      confirmadoEn: estado === "confirmado" ? new Date() : turno.confirmadoEn,
      canceladoMotivo: estado === "cancelado" ? motivo || null : turno.canceladoMotivo,
    },
  });
  await auditar(u.usuarioId, "turno", id, "editar", { estado: { antes: turno.estado, despues: estado } });
  revalidatePath("/agenda");
  revalidatePath(`/agenda/turno/${id}`);
  revalidatePath("/");
}

export async function irADia(formData: FormData) {
  const dia = String(formData.get("dia") || isoDia());
  redirect(`/agenda?dia=${dia}`);
}
