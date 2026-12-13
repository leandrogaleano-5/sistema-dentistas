import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirUsuario, ROLES_CLINICOS } from "@/lib/auth";
import { opcionesProfesionales, opcionesServicios, turnosSinAtencion } from "@/lib/consultas";
import { Tarjeta, Titulo } from "@/components/ui";
import { fechaHora, isoDia } from "@/lib/formato";
import { FormAtencion } from "./form-atencion";

export default async function NuevaAtencion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ turno?: string }> }) {
  const u = await requerirUsuario(ROLES_CLINICOS);
  const { id } = await params;
  const { turno: turnoId } = await searchParams;
  const paciente = await db.paciente.findFirst({ where: { id, consultorioId: u.consultorioId } });
  if (!paciente) notFound();

  const [profesionales, servicios, turnosHoy, coberturas] = await Promise.all([
    opcionesProfesionales(u.consultorioId),
    opcionesServicios(u.consultorioId),
    turnosSinAtencion(id),
    paciente.obraSocialId
      ? db.servicioCobertura.findMany({ where: { obraSocialId: paciente.obraSocialId, vigenteDesde: { lte: new Date() } }, orderBy: { vigenteDesde: "desc" } })
      : Promise.resolve([]),
  ]);

  // La cobertura vigente es la más reciente por servicio
  const cobertura: Record<string, { cubierto: number; copago: number }> = {};
  for (const c of coberturas) {
    if (!cobertura[c.servicioId]) cobertura[c.servicioId] = { cubierto: Number(c.montoCubierto), copago: Number(c.copago) };
  }

  return (
    <>
      <Titulo>Registrar atención · {paciente.apellido}, {paciente.nombre}</Titulo>
      {paciente.alergias && (
        <div className="mb-4 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span className="font-semibold">Alergias:</span> {paciente.alergias}
        </div>
      )}
      <Tarjeta>
        <FormAtencion
          pacienteId={id}
          profesionales={profesionales}
          profesionalPorDefecto={u.profesionalId ?? undefined}
          servicios={servicios}
          cobertura={cobertura}
          turnos={turnosHoy.map((t) => ({ id: t.id, texto: `${fechaHora(t.inicio)}${t.servicio ? ` · ${t.servicio.nombre}` : ""}`, motivo: t.motivo ?? "", profesionalId: t.profesionalId, servicioId: t.servicioId }))}
          turnoInicial={turnoId}
          hoy={isoDia()}
        />
      </Tarjeta>
    </>
  );
}
