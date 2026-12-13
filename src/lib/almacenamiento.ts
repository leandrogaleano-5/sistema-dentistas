import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Almacenamiento de archivos de pacientes.
 * Hoy guarda en disco (UPLOAD_DIR). Para producción se reemplaza esta implementación
 * por un bucket privado S3/R2 sin tocar el resto del sistema.
 */
const raiz = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./storage");

function rutaSegura(clave: string) {
  const r = path.resolve(/*turbopackIgnore: true*/ raiz(), clave);
  if (!r.startsWith(raiz() + path.sep)) throw new Error("Ruta de archivo inválida");
  return r;
}

export async function guardarArchivo(clave: string, contenido: Buffer) {
  const destino = rutaSegura(clave);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(destino), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ destino, contenido);
}

export async function leerArchivo(clave: string) {
  return readFile(/*turbopackIgnore: true*/ rutaSegura(clave));
}
