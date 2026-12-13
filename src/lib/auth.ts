import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESION, leerSesion, type DatosSesion } from "./session";

export type Rol = DatosSesion["rol"];

/** Usuario actual o redirige al login. Usar en cada página y cada Server Action. */
export async function requerirUsuario(roles?: Rol[]): Promise<DatosSesion> {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  const sesion = await leerSesion(token);
  if (!sesion) redirect("/login");
  if (roles && !roles.includes(sesion.rol)) redirect("/sin-permiso");
  return sesion;
}

/** Quién puede leer la historia clínica y los archivos clínicos. */
export const ROLES_CLINICOS: Rol[] = ["admin", "profesional"];
export const ROLES_CAJA: Rol[] = ["admin", "recepcion"];

export function puedeVerClinica(rol: Rol) {
  return ROLES_CLINICOS.includes(rol);
}
