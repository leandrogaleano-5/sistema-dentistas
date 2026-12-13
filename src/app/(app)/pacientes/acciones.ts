"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { errorAmigable, opcional, validar } from "@/lib/acciones";
import type { EstadoAccion } from "@/components/form-accion";

const esquemaPaciente = z.object({
  nombre: z.string({ message: "es obligatorio" }).min(1),
  apellido: z.string({ message: "es obligatorio" }).min(1),
  dni: z.string().regex(/^\d{6,9}$/, "DNI: solo números, entre 6 y 9 dígitos").optional(),
  fechaNacimiento: opcional,
  sexo: opcional,
  telefono: opcional,
  email: z.email("email inválido").optional(),
  direccion: opcional,
  obraSocialId: opcional,
  nroAfiliado: opcional,
  planCobertura: opcional,
  alergias: opcional,
  antecedentes: opcional,
  profesionalCabeceraId: opcional,
  comoNosConocio: opcional,
  aceptaRecordatorios: opcional,
});

/** Normaliza un teléfono argentino a formato internacional para WhatsApp (+549…). */
function normalizarTelefono(tel?: string) {
  if (!tel) return undefined;
  let d = tel.replace(/\D/g, "");
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("9")) d = d.slice(1);
  if (d.startsWith("0")) d = d.slice(1);
  d = d.replace(/^(\d{2,4})15/, "$1"); // quita el 15 después del código de área
  return d.length >= 10 ? `+549${d}` : tel;
}

function aDatos(d: z.infer<typeof esquemaPaciente>) {
  return {
    nombre: d.nombre,
    apellido: d.apellido,
    dni: d.dni ?? null,
    fechaNacimiento: d.fechaNacimiento ? new Date(`${d.fechaNacimiento}T00:00:00Z`) : null,
    sexo: d.sexo ?? null,
    telefono: normalizarTelefono(d.telefono) ?? null,
    email: d.email?.toLowerCase() ?? null,
    direccion: d.direccion ?? null,
    obraSocialId: d.obraSocialId ?? null,
    nroAfiliado: d.nroAfiliado ?? null,
    planCobertura: d.planCobertura ?? null,
    alergias: d.alergias ?? null,
    antecedentes: d.antecedentes ?? null,
    profesionalCabeceraId: d.profesionalCabeceraId ?? null,
    comoNosConocio: d.comoNosConocio ?? null,
    aceptaRecordatorios: d.aceptaRecordatorios === "on",
  };
}

export async function crearPaciente(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario();
  const v = validar(esquemaPaciente, formData);
  if ("error" in v) return v;
  let id: string;
  try {
    const p = await db.paciente.create({ data: { ...aDatos(v.datos), consultorioId: u.consultorioId } });
    id = p.id;
    await auditar(u.usuarioId, "paciente", p.id, "crear");
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/pacientes");
  redirect(`/pacientes/${id}`);
}

export async function editarPaciente(id: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario();
  const v = validar(esquemaPaciente, formData);
  if ("error" in v) return v;
  try {
    const previo = await db.paciente.findFirstOrThrow({ where: { id, consultorioId: u.consultorioId } });
    const datos = aDatos(v.datos);
    await db.paciente.update({ where: { id: previo.id }, data: datos });
    await auditar(u.usuarioId, "paciente", id, "editar", { antes: previo, despues: datos });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath(`/pacientes/${id}`);
  redirect(`/pacientes/${id}`);
}
