import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { COOKIE_SESION, leerSesion } from "@/lib/session";
import { puedeVerClinica } from "@/lib/auth";
import { leerArchivo } from "@/lib/almacenamiento";
import { auditar } from "@/lib/audit";

// Descarga autenticada: los archivos nunca son públicos y cada acceso queda auditado.
export async function GET(_req: Request, ctx: RouteContext<"/api/archivos/[id]">) {
  const sesion = await leerSesion((await cookies()).get(COOKIE_SESION)?.value);
  if (!sesion || !puedeVerClinica(sesion.rol)) return new Response("No autorizado", { status: 403 });
  const { id } = await ctx.params;
  const archivo = await db.archivo.findFirst({ where: { id, paciente: { consultorioId: sesion.consultorioId } } });
  if (!archivo) return new Response("No encontrado", { status: 404 });
  const contenido = await leerArchivo(archivo.storageKey);
  await auditar(sesion.usuarioId, "archivo", archivo.id, "ver");
  return new Response(new Uint8Array(contenido), {
    headers: {
      "Content-Type": archivo.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(archivo.nombreOriginal)}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
