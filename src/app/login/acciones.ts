"use server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { COOKIE_SESION, firmarSesion, opcionesCookie } from "@/lib/session";
import type { EstadoAccion } from "@/components/form-accion";

export async function iniciarSesion(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const usuario = await db.usuario.findUnique({ where: { email }, include: { profesional: true } });
  const valido = usuario && usuario.activo && (await bcrypt.compare(password, usuario.passwordHash));
  if (!valido) return { error: "Email o contraseña incorrectos." };

  const token = await firmarSesion({
    usuarioId: usuario.id,
    consultorioId: usuario.consultorioId,
    rol: usuario.rol,
    nombre: usuario.nombre,
    profesionalId: usuario.profesional?.id ?? null,
  });
  (await cookies()).set(COOKIE_SESION, token, opcionesCookie);
  await db.usuario.update({ where: { id: usuario.id }, data: { ultimoAcceso: new Date() } });
  redirect("/");
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE_SESION);
  redirect("/login");
}
