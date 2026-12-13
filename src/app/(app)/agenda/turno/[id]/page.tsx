import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { puedeVerClinica, requerirUsuario } from "@/lib/auth";
import { opcionesBoxes, opcionesProfesionales } from "@/lib/consultas";
import { FormAccion } from "@/components/form-accion";
import { Boton, BotonLink, Campo, COLOR_ESTADO_TURNO, Etiqueta, Input, Select, Tarjeta, Textarea, Titulo } from "@/components/ui";
import { ETIQUETA_ESTADO_TURNO, fechaHora, hora, isoDia } from "@/lib/formato";
import { cambiarEstadoTurno, reprogramarTurno } from "../../acciones";

export default async function DetalleTurno({ params }: { params: Promise<{ id: string }> }) {
  const u = await requerirUsuario();
  const { id } = await params;
  const t = await db.turno.findFirst({
    where: { id, consultorioId: u.consultorioId },
    include: { paciente: { include: { obraSocial: true } }, profesional: true, servicio: true, box: true, atencion: true, creadoPor: true },
  });
  if (!t) notFound();
  const [profesionales, boxes] = await Promise.all([opcionesProfesionales(u.consultorioId), opcionesBoxes(u.consultorioId)]);
  const dia = isoDia(t.inicio);
  const duracion = Math.round((t.fin.getTime() - t.inicio.getTime()) / 60000);
  const activo = !["atendido", "cancelado", "ausente"].includes(t.estado);

  const boton = (estado: Parameters<typeof cambiarEstadoTurno>[1], texto: string, variante: "primario" | "secundario" | "peligro" = "secundario") => (
    <form action={cambiarEstadoTurno.bind(null, t.id, estado)}>
      <Boton variante={variante}>{texto}</Boton>
    </form>
  );

  return (
    <>
      <Titulo accion={<BotonLink variante="secundario" href={`/agenda?dia=${dia}`}>Volver a la agenda</BotonLink>}>
        Turno · {fechaHora(t.inicio)}
      </Titulo>
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Datos del turno">
          <dl className="grid grid-cols-[9rem_1fr] gap-2 text-sm">
            <dt className="text-slate-500">Paciente</dt>
            <dd><Link href={`/pacientes/${t.pacienteId}`} className="font-medium text-teal-700 hover:underline">{t.paciente.apellido}, {t.paciente.nombre}</Link>{t.esPrimeraVez && <> <Etiqueta color="ambar">1ª vez</Etiqueta></>}</dd>
            <dt className="text-slate-500">Cobertura</dt><dd>{t.paciente.obraSocial?.nombre ?? "Particular"}</dd>
            <dt className="text-slate-500">Teléfono</dt><dd>{t.paciente.telefono}</dd>
            <dt className="text-slate-500">Horario</dt><dd>{hora(t.inicio)} a {hora(t.fin)} ({duracion} min)</dd>
            <dt className="text-slate-500">Profesional</dt><dd>{t.profesional.nombre} {t.profesional.apellido}</dd>
            <dt className="text-slate-500">Box</dt><dd>{t.box?.nombre ?? "—"}</dd>
            <dt className="text-slate-500">Servicio</dt><dd>{t.servicio?.nombre ?? "—"}</dd>
            <dt className="text-slate-500">Motivo</dt><dd>{t.motivo ?? "—"}</dd>
            {t.notas && <><dt className="text-slate-500">Notas</dt><dd className="whitespace-pre-wrap">{t.notas}</dd></>}
            <dt className="text-slate-500">Estado</dt><dd><Etiqueta color={COLOR_ESTADO_TURNO[t.estado]}>{ETIQUETA_ESTADO_TURNO[t.estado]}</Etiqueta>{t.canceladoMotivo && ` · ${t.canceladoMotivo}`}</dd>
            <dt className="text-slate-500">Cargado por</dt><dd>{t.creadoPor?.nombre ?? "—"} · {fechaHora(t.creadoEn)}</dd>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            {(t.estado === "reservado") && boton("confirmado", "Confirmar")}
            {["reservado", "confirmado"].includes(t.estado) && boton("en_sala", "Llegó (en sala)", "primario")}
            {t.estado === "en_sala" && puedeVerClinica(u.rol) && !t.atencion && <BotonLink href={`/pacientes/${t.pacienteId}/atencion?turno=${t.id}`}>Atender</BotonLink>}
            {t.estado === "en_sala" && boton("atendido", "Marcar atendido")}
            {["reservado", "confirmado"].includes(t.estado) && boton("ausente", "No vino")}
            {["ausente", "cancelado"].includes(t.estado) && boton("reservado", "Reactivar")}
          </div>
          {["reservado", "confirmado"].includes(t.estado) && (
            <form action={cambiarEstadoTurno.bind(null, t.id, "cancelado")} className="mt-4 flex items-end gap-2">
              <Campo label="Cancelar turno" className="flex-1"><Input name="motivo" placeholder="Motivo (opcional)" /></Campo>
              <Boton variante="peligro">Cancelar</Boton>
            </form>
          )}
        </Tarjeta>
        {activo && (
          <Tarjeta titulo="Reprogramar">
            <FormAccion accion={reprogramarTurno.bind(null, t.id)} textoBoton="Guardar cambios">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Profesional">
                  <Select name="profesionalId" defaultValue={t.profesionalId}>
                    {profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </Select>
                </Campo>
                <Campo label="Box">
                  <Select name="boxId" defaultValue={t.boxId ?? ""}>
                    <option value="">Sin box</option>
                    {boxes.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                  </Select>
                </Campo>
                <Campo label="Día"><Input type="date" name="dia" defaultValue={dia} required /></Campo>
                <Campo label="Hora"><Input type="time" name="hora" defaultValue={hora(t.inicio)} step={300} required /></Campo>
                <Campo label="Duración (min)"><Input type="number" name="duracionMin" defaultValue={duracion} min={5} step={5} required /></Campo>
              </div>
              <Campo label="Notas"><Textarea name="notas" defaultValue={t.notas ?? ""} rows={2} /></Campo>
            </FormAccion>
          </Tarjeta>
        )}
      </div>
    </>
  );
}
