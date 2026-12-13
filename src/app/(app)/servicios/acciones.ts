"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { errorAmigable, montoPesos, opcional, validar } from "@/lib/acciones";
import type { EstadoAccion } from "@/components/form-accion";

const esquemaServicio = z.object({
  nombre: z.string({ message: "es obligatorio" }).min(1),
  codigo: opcional,
  categoria: opcional,
  duracionMin: z.coerce.number().int().min(5, "mínimo 5 minutos").max(480),
  precioParticular: montoPesos,
  requierePieza: opcional,
  activo: opcional,
});

function aDatos(d: z.infer<typeof esquemaServicio>) {
  return {
    nombre: d.nombre,
    codigo: d.codigo ?? null,
    categoria: d.categoria ?? null,
    duracionMin: d.duracionMin,
    precioParticular: d.precioParticular,
    requierePieza: d.requierePieza === "on",
  };
}

export async function crearServicio(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(["admin"]);
  const v = validar(esquemaServicio, formData);
  if ("error" in v) return v;
  try {
    const s = await db.servicio.create({ data: { ...aDatos(v.datos), consultorioId: u.consultorioId } });
    await auditar(u.usuarioId, "servicio", s.id, "crear");
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/servicios");
  return { ok: "Servicio creado." };
}

export async function editarServicio(id: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(["admin"]);
  const v = validar(esquemaServicio, formData);
  if ("error" in v) return v;
  try {
    const previo = await db.servicio.findFirstOrThrow({ where: { id, consultorioId: u.consultorioId } });
    const datos = { ...aDatos(v.datos), activo: v.datos.activo === "on" };
    await db.servicio.update({ where: { id }, data: datos });
    await auditar(u.usuarioId, "servicio", id, "editar", { antes: previo, despues: datos });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/servicios");
  redirect("/servicios");
}

const esquemaCobertura = z.object({
  obraSocialId: z.string().uuid({ message: "elegí la obra social" }),
  montoCubierto: montoPesos,
  copago: montoPesos,
  vigenteDesde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function guardarCobertura(servicioId: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(["admin"]);
  const v = validar(esquemaCobertura, formData);
  if ("error" in v) return v;
  const d = v.datos;
  try {
    await db.servicio.findFirstOrThrow({ where: { id: servicioId, consultorioId: u.consultorioId } });
    const vigenteDesde = new Date(`${d.vigenteDesde}T00:00:00Z`);
    // Un arancel nuevo no pisa el anterior: queda la historia por fecha de vigencia.
    await db.servicioCobertura.upsert({
      where: { servicioId_obraSocialId_vigenteDesde: { servicioId, obraSocialId: d.obraSocialId, vigenteDesde } },
      create: { servicioId, obraSocialId: d.obraSocialId, vigenteDesde, montoCubierto: d.montoCubierto, copago: d.copago },
      update: { montoCubierto: d.montoCubierto, copago: d.copago },
    });
    await auditar(u.usuarioId, "servicio_cobertura", servicioId, "editar", d);
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath(`/servicios/${servicioId}`);
  return { ok: "Cobertura guardada." };
}
