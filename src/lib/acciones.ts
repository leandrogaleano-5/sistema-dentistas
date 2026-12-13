import "server-only";
import { z } from "zod";
import type { EstadoAccion } from "@/components/form-accion";

/** Convierte FormData en objeto validado o devuelve el primer error en castellano. */
export function validar<T extends z.ZodType>(esquema: T, formData: FormData): { datos: z.infer<T> } | { error: string } {
  const crudo: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") crudo[k] = v.trim() === "" ? undefined : v.trim();
  }
  const r = esquema.safeParse(crudo);
  if (!r.success) {
    const p = r.error.issues[0];
    return { error: `${p.path.join(".") || "Formulario"}: ${p.message}` };
  }
  return { datos: r.data };
}

/** Traduce errores conocidos de la base a mensajes para el usuario. */
export function errorAmigable(e: unknown): EstadoAccion {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("turno_profesional_sin_superposicion")) return { error: "El profesional ya tiene un turno en ese horario." };
  if (msg.includes("turno_box_sin_superposicion")) return { error: "Ese box ya está ocupado en ese horario." };
  if (msg.includes("uq_caja_abierta")) return { error: "Ya hay una caja abierta." };
  if (msg.includes("Unique constraint") || msg.includes("P2002")) return { error: "Ya existe un registro con esos datos (por ejemplo, el mismo DNI o email)." };
  if (msg.includes("historia clínica no se modifica")) return { error: "La historia clínica no se modifica: registrá una nueva atención." };
  console.error(e);
  return { error: "No se pudo guardar. Revisá los datos e intentá de nuevo." };
}

export const opcional = z.string().optional();
export const montoPesos = z.coerce.number({ message: "tiene que ser un número" }).min(0, "no puede ser negativo");
