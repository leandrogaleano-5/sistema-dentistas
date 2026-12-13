"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { errorAmigable, opcional, validar } from "@/lib/acciones";
import { instanteLocal } from "@/lib/formato";
import type { EstadoAccion } from "@/components/form-accion";

const admin = () => requerirUsuario(["admin"]);
const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "hora inválida");

export async function crearUsuario(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await admin();
  const v = validar(
    z.object({
      nombre: z.string({ message: "es obligatorio" }).min(1),
      email: z.email("email inválido"),
      password: z.string({ message: "es obligatoria" }).min(8, "la contraseña necesita al menos 8 caracteres"),
      rol: z.enum(["admin", "profesional", "recepcion"]),
      // Si es profesional, se crea su ficha de profesional
      apellido: opcional,
      matricula: opcional,
      especialidad: opcional,
      colorAgenda: opcional,
    }),
    formData,
  );
  if ("error" in v) return v;
  const d = v.datos;
  if (d.rol === "profesional" && (!d.apellido || !d.matricula)) return { error: "Para un profesional cargá apellido y matrícula." };
  try {
    const nuevo = await db.usuario.create({
      data: {
        consultorioId: u.consultorioId,
        nombre: d.rol === "profesional" ? `${d.nombre} ${d.apellido}` : d.nombre,
        email: d.email.toLowerCase(),
        passwordHash: await bcrypt.hash(d.password, 10),
        rol: d.rol,
        profesional: d.rol === "profesional"
          ? { create: { consultorioId: u.consultorioId, nombre: d.nombre, apellido: d.apellido!, matricula: d.matricula!, especialidad: d.especialidad ?? null, colorAgenda: d.colorAgenda ?? "#3B82F6" } }
          : undefined,
      },
    });
    await auditar(u.usuarioId, "usuario", nuevo.id, "crear", { email: d.email, rol: d.rol });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/configuracion");
  return { ok: "Usuario creado." };
}

export async function alternarUsuario(id: string) {
  const u = await admin();
  if (id === u.usuarioId) return; // no te podés desactivar a vos mismo
  const usuario = await db.usuario.findFirstOrThrow({ where: { id, consultorioId: u.consultorioId } });
  await db.usuario.update({ where: { id }, data: { activo: !usuario.activo } });
  await db.profesional.updateMany({ where: { usuarioId: id }, data: { activo: !usuario.activo } });
  await auditar(u.usuarioId, "usuario", id, "editar", { activo: !usuario.activo });
  revalidatePath("/configuracion");
}

export async function crearBox(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await admin();
  const v = validar(z.object({ nombre: z.string({ message: "es obligatorio" }).min(1), descripcion: opcional }), formData);
  if ("error" in v) return v;
  try {
    await db.box.create({ data: { consultorioId: u.consultorioId, nombre: v.datos.nombre, descripcion: v.datos.descripcion ?? null } });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/configuracion");
  return { ok: "Box agregado." };
}

export async function crearHorario(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await admin();
  const v = validar(
    z.object({
      profesionalId: z.string().uuid({ message: "elegí el profesional" }),
      boxId: opcional,
      horaDesde: hhmm,
      horaHasta: hhmm,
    }),
    formData,
  );
  if ("error" in v) return v;
  const dias = formData.getAll("dias").map(Number).filter((n) => n >= 1 && n <= 7);
  if (dias.length === 0) return { error: "Elegí al menos un día." };
  if (v.datos.horaHasta <= v.datos.horaDesde) return { error: "La hora de fin tiene que ser posterior a la de inicio." };
  try {
    await db.profesional.findFirstOrThrow({ where: { id: v.datos.profesionalId, consultorioId: u.consultorioId } });
    await db.horarioProfesional.createMany({
      data: dias.map((diaSemana) => ({ profesionalId: v.datos.profesionalId, boxId: v.datos.boxId ?? null, diaSemana, horaDesde: v.datos.horaDesde, horaHasta: v.datos.horaHasta })),
    });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/configuracion");
  revalidatePath("/agenda");
  return { ok: "Horario agregado." };
}

export async function borrarHorario(id: string) {
  const u = await admin();
  await db.horarioProfesional.deleteMany({ where: { id, profesional: { consultorioId: u.consultorioId } } });
  revalidatePath("/configuracion");
  revalidatePath("/agenda");
}

export async function crearBloqueo(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  await admin();
  const v = validar(
    z.object({
      profesionalId: opcional,
      desdeDia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      desdeHora: hhmm.default("00:00"),
      hastaDia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      hastaHora: hhmm.default("23:59"),
      motivo: opcional,
    }),
    formData,
  );
  if ("error" in v) return v;
  const d = v.datos;
  const desde = instanteLocal(d.desdeDia, d.desdeHora);
  const hasta = instanteLocal(d.hastaDia, d.hastaHora);
  if (hasta <= desde) return { error: "El fin del bloqueo tiene que ser posterior al inicio." };
  try {
    await db.bloqueoAgenda.create({ data: { profesionalId: d.profesionalId ?? null, desde, hasta, motivo: d.motivo ?? null } });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/configuracion");
  revalidatePath("/agenda");
  return { ok: "Bloqueo agregado." };
}

export async function borrarBloqueo(id: string) {
  await admin();
  await db.bloqueoAgenda.delete({ where: { id } });
  revalidatePath("/configuracion");
  revalidatePath("/agenda");
}
