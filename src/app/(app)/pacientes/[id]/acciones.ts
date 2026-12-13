"use server";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario, ROLES_CAJA, ROLES_CLINICOS } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { guardarArchivo } from "@/lib/almacenamiento";
import { errorAmigable, opcional, validar } from "@/lib/acciones";
import { cajaAbierta } from "@/lib/consultas";
import type { EstadoAccion } from "@/components/form-accion";

async function pacienteDelConsultorio(id: string, consultorioId: string) {
  return db.paciente.findFirstOrThrow({ where: { id, consultorioId } });
}

// ---------------------------------------------------------------- Atención
const esquemaPrestacion = z.object({
  servicioId: z.string().uuid(),
  pieza: z.coerce.number().int().min(11).max(85).nullable().optional(),
  cara: z.enum(["oclusal", "mesial", "distal", "vestibular", "lingual_palatina", "completa"]).nullable().optional(),
  precio: z.coerce.number().min(0),
  aCargoObraSocial: z.coerce.number().min(0),
  nroAutorizacion: z.string().nullable().optional(),
});

const esquemaAtencion = z.object({
  profesionalId: z.string().uuid({ message: "elegí el profesional" }),
  turnoId: opcional,
  motivoConsulta: opcional,
  diagnostico: opcional,
  evolucion: z.string({ message: "contá qué se hizo en la visita" }).min(1),
  indicaciones: opcional,
  proximoControl: opcional,
  prestaciones: z.string().optional(),
});

export async function registrarAtencion(pacienteId: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(ROLES_CLINICOS);
  const v = validar(esquemaAtencion, formData);
  if ("error" in v) return v;
  const d = v.datos;
  const prestaciones = z.array(esquemaPrestacion).safeParse(JSON.parse(d.prestaciones || "[]"));
  if (!prestaciones.success) return { error: "Revisá las prestaciones: pieza entre 11 y 85 y precios válidos." };
  for (const p of prestaciones.data) {
    if (p.aCargoObraSocial > p.precio) return { error: "Lo que cubre la obra social no puede superar el precio." };
  }

  try {
    await pacienteDelConsultorio(pacienteId, u.consultorioId);
    const atencion = await db.$transaction(async (tx) => {
      const a = await tx.atencion.create({
        data: {
          pacienteId,
          profesionalId: d.profesionalId,
          turnoId: d.turnoId ?? null,
          motivoConsulta: d.motivoConsulta ?? null,
          diagnostico: d.diagnostico ?? null,
          evolucion: d.evolucion,
          indicaciones: d.indicaciones ?? null,
          proximoControl: d.proximoControl ? new Date(`${d.proximoControl}T00:00:00Z`) : null,
          prestaciones: {
            create: prestaciones.data.map((p) => ({
              servicioId: p.servicioId,
              pieza: p.pieza ?? null,
              cara: p.cara ?? null,
              precio: p.precio,
              aCargoObraSocial: p.aCargoObraSocial,
              aCargoPaciente: p.precio - p.aCargoObraSocial,
              nroAutorizacion: p.nroAutorizacion ?? null,
            })),
          },
        },
      });
      if (d.turnoId) await tx.turno.updateMany({ where: { id: d.turnoId, pacienteId }, data: { estado: "atendido" } });
      return a;
    });
    await auditar(u.usuarioId, "atencion", atencion.id, "crear", { prestaciones: prestaciones.data.length });
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath(`/pacientes/${pacienteId}`);
  redirect(`/pacientes/${pacienteId}?tab=historia`);
}

// ---------------------------------------------------------------- Archivos
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "application/pdf", "image/heic", "application/dicom"];
const MAX_BYTES = 20 * 1024 * 1024;

export async function subirArchivo(pacienteId: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(ROLES_CLINICOS);
  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elegí un archivo." };
  if (archivo.size > MAX_BYTES) return { error: "El archivo supera los 20 MB." };
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) return { error: "Formato no permitido. Usá JPG, PNG, WEBP, HEIC, PDF o DICOM." };
  const tipo = z.enum(["radiografia", "foto", "estudio", "consentimiento", "receta", "otro"]).catch("otro").parse(formData.get("tipo"));
  const piezaTxt = String(formData.get("pieza") ?? "").trim();
  const pieza = piezaTxt ? Number(piezaTxt) : null;
  if (pieza !== null && !(pieza >= 11 && pieza <= 85)) return { error: "La pieza va entre 11 y 85 (numeración FDI)." };

  try {
    await pacienteDelConsultorio(pacienteId, u.consultorioId);
    const ext = path.extname(archivo.name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 8);
    const clave = `${pacienteId}/${randomUUID()}${ext}`;
    await guardarArchivo(clave, Buffer.from(await archivo.arrayBuffer()), archivo.type);
    const a = await db.archivo.create({
      data: {
        pacienteId,
        tipo,
        pieza,
        nombreOriginal: archivo.name.slice(0, 200),
        storageKey: clave,
        mimeType: archivo.type,
        tamanoBytes: archivo.size,
        descripcion: String(formData.get("descripcion") ?? "").trim() || null,
        subidoPorId: u.usuarioId,
      },
    });
    await auditar(u.usuarioId, "archivo", a.id, "crear");
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath(`/pacientes/${pacienteId}`);
  return { ok: "Archivo subido." };
}

// ---------------------------------------------------------------- Pagos
const esquemaPago = z.object({
  monto: z.coerce.number({ message: "tiene que ser un número" }).positive("tiene que ser mayor a cero"),
  medio: z.enum(["efectivo", "debito", "credito", "transferencia", "mercado_pago", "obra_social", "otro"]),
  referencia: opcional,
});

export async function registrarPago(pacienteId: string, _: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const u = await requerirUsuario(ROLES_CAJA);
  const v = validar(esquemaPago, formData);
  if ("error" in v) return v;
  const caja = await cajaAbierta(u.consultorioId);
  if (!caja) return { error: "No hay caja abierta. Abrila desde la sección Caja para registrar cobros." };
  try {
    const paciente = await pacienteDelConsultorio(pacienteId, u.consultorioId);
    const pago = await db.$transaction(async (tx) => {
      const p = await tx.pago.create({
        data: { pacienteId, monto: v.datos.monto, medio: v.datos.medio, referencia: v.datos.referencia ?? null, registradoPorId: u.usuarioId },
      });
      await tx.movimientoCaja.create({
        data: {
          cajaSesionId: caja.id,
          tipo: "ingreso",
          concepto: `Pago de ${paciente.apellido}, ${paciente.nombre}`,
          categoria: "Cobro a pacientes",
          monto: v.datos.monto,
          medio: v.datos.medio,
          pagoId: p.id,
          registradoPorId: u.usuarioId,
        },
      });
      return p;
    });
    await auditar(u.usuarioId, "pago", pago.id, "crear", v.datos);
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath(`/pacientes/${pacienteId}`);
  revalidatePath("/caja");
  return { ok: "Pago registrado." };
}

export async function anularPago(pacienteId: string, pagoId: string) {
  const u = await requerirUsuario(["admin"]);
  await db.$transaction(async (tx) => {
    const pago = await tx.pago.findFirstOrThrow({ where: { id: pagoId, pacienteId, paciente: { consultorioId: u.consultorioId } } });
    await tx.pago.update({ where: { id: pago.id }, data: { anulado: true } });
    await tx.movimientoCaja.updateMany({ where: { pagoId: pago.id }, data: { anulado: true } });
  });
  await auditar(u.usuarioId, "pago", pagoId, "anular");
  revalidatePath(`/pacientes/${pacienteId}`);
  revalidatePath("/caja");
}
