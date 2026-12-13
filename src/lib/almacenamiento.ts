import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Almacenamiento de archivos de pacientes.
 * - Con S3_BUCKET configurado: bucket privado compatible con S3 (Cloudflare R2, AWS S3, Backblaze B2).
 * - Sin S3_BUCKET: disco local en UPLOAD_DIR (para desarrollo).
 */
interface Almacen {
  guardar(clave: string, contenido: Buffer, mime: string): Promise<void>;
  leer(clave: string): Promise<Buffer>;
}

class AlmacenDisco implements Almacen {
  private raiz = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./storage");

  private ruta(clave: string) {
    const r = path.resolve(/*turbopackIgnore: true*/ this.raiz, clave);
    if (!r.startsWith(this.raiz + path.sep)) throw new Error("Ruta de archivo inválida");
    return r;
  }

  async guardar(clave: string, contenido: Buffer) {
    const destino = this.ruta(clave);
    await mkdir(/*turbopackIgnore: true*/ path.dirname(destino), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ destino, contenido);
  }

  async leer(clave: string) {
    return readFile(/*turbopackIgnore: true*/ this.ruta(clave));
  }
}

class AlmacenS3 implements Almacen {
  private cliente = new S3Client({
    region: process.env.S3_REGION ?? "auto",
    endpoint: process.env.S3_ENDPOINT, // R2: https://<cuenta>.r2.cloudflarestorage.com
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
  });
  private bucket = process.env.S3_BUCKET!;

  async guardar(clave: string, contenido: Buffer, mime: string) {
    await this.cliente.send(new PutObjectCommand({ Bucket: this.bucket, Key: clave, Body: contenido, ContentType: mime }));
  }

  async leer(clave: string) {
    const r = await this.cliente.send(new GetObjectCommand({ Bucket: this.bucket, Key: clave }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }
}

let almacen: Almacen | undefined;
function obtener(): Almacen {
  almacen ??= process.env.S3_BUCKET ? new AlmacenS3() : new AlmacenDisco();
  return almacen;
}

export function guardarArchivo(clave: string, contenido: Buffer, mime = "application/octet-stream") {
  return obtener().guardar(clave, contenido, mime);
}

export function leerArchivo(clave: string) {
  return obtener().leer(clave);
}
