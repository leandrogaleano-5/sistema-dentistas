import "server-only";
import { db } from "./db";

export async function auditar(
  usuarioId: string,
  tabla: string,
  registroId: string,
  accion: "crear" | "editar" | "anular" | "ver",
  cambios?: unknown,
) {
  await db.auditoria.create({
    data: { usuarioId, tabla, registroId, accion, cambios: cambios === undefined ? undefined : JSON.parse(JSON.stringify(cambios)) },
  });
}
