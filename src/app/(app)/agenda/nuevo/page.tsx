import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { opcionesBoxes, opcionesProfesionales, opcionesServicios } from "@/lib/consultas";
import { FormAccion } from "@/components/form-accion";
import { BotonLink, Campo, Input, Select, Tarjeta, Textarea, Titulo } from "@/components/ui";
import { isoDia } from "@/lib/formato";
import { crearTurno } from "../acciones";
import { CamposServicioDuracion } from "./servicio-duracion";

export default async function NuevoTurno({ searchParams }: { searchParams: Promise<{ paciente?: string; dia?: string; hora?: string; profesional?: string; q?: string }> }) {
  const u = await requerirUsuario();
  const sp = await searchParams;
  const paciente = sp.paciente ? await db.paciente.findFirst({ where: { id: sp.paciente, consultorioId: u.consultorioId }, include: { obraSocial: true } }) : null;
  const params = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "q" && k !== "paciente") as [string, string][]);

  if (!paciente) {
    const q = sp.q?.trim() ?? "";
    const resultados = q
      ? await db.paciente.findMany({
          where: { consultorioId: u.consultorioId, activo: true, OR: [{ apellido: { contains: q, mode: "insensitive" } }, { nombre: { contains: q, mode: "insensitive" } }, { dni: { contains: q } }] },
          take: 20,
          orderBy: { apellido: "asc" },
        })
      : [];
    return (
      <>
        <Titulo>Nuevo turno · elegí el paciente</Titulo>
        <Tarjeta>
          <form className="mb-4 flex gap-2">
            {[...params.entries()].map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <Input name="q" defaultValue={q} placeholder="Apellido, nombre o DNI" autoFocus className="w-full max-w-md" />
          </form>
          <ul className="divide-y divide-slate-100">
            {resultados.map((p) => (
              <li key={p.id}>
                <Link href={`/agenda/nuevo?${params.toString()}&paciente=${p.id}`} className="block px-2 py-2 text-sm hover:bg-slate-50">
                  <span className="font-medium">{p.apellido}, {p.nombre}</span> <span className="text-slate-500">{p.dni && `· DNI ${p.dni}`}</span>
                </Link>
              </li>
            ))}
          </ul>
          {q && resultados.length === 0 && <p className="text-sm text-slate-500">No hay pacientes con ese dato.</p>}
          <div className="mt-4"><BotonLink variante="secundario" href="/pacientes/nuevo">Es un paciente nuevo: cargarlo</BotonLink></div>
        </Tarjeta>
      </>
    );
  }

  const [profesionales, boxes, servicios] = await Promise.all([opcionesProfesionales(u.consultorioId), opcionesBoxes(u.consultorioId), opcionesServicios(u.consultorioId)]);
  return (
    <>
      <Titulo>Nuevo turno · {paciente.apellido}, {paciente.nombre}</Titulo>
      <Tarjeta>
        <p className="mb-4 text-sm text-slate-600">{paciente.obraSocial?.nombre ?? "Particular"}{paciente.telefono && ` · ${paciente.telefono}`} · <Link className="text-teal-700 hover:underline" href={`/agenda/nuevo?${params.toString()}`}>cambiar paciente</Link></p>
        <FormAccion accion={crearTurno} textoBoton="Dar turno">
          <input type="hidden" name="pacienteId" value={paciente.id} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo label="Profesional *">
              <Select name="profesionalId" required defaultValue={sp.profesional ?? paciente.profesionalCabeceraId ?? u.profesionalId ?? ""}>
                <option value="" disabled>Elegí…</option>
                {profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </Select>
            </Campo>
            <Campo label="Día *"><Input type="date" name="dia" required defaultValue={sp.dia ?? isoDia()} /></Campo>
            <Campo label="Hora *"><Input type="time" name="hora" required step={300} defaultValue={sp.hora ?? ""} /></Campo>
            <CamposServicioDuracion servicios={servicios} />
            <Campo label="Box" ayuda="Si lo dejás vacío, se usa el box del horario del profesional">
              <Select name="boxId" defaultValue="">
                <option value="">Automático</option>
                {boxes.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </Select>
            </Campo>
            <Campo label="Cómo pidió el turno">
              <Select name="origen" defaultValue="recepcion">
                <option value="recepcion">En recepción</option>
                <option value="telefono">Teléfono</option>
                <option value="whatsapp">WhatsApp</option>
              </Select>
            </Campo>
          </div>
          <Campo label="Motivo"><Input name="motivo" placeholder="Dolor, control, limpieza…" /></Campo>
          <Campo label="Notas internas"><Textarea name="notas" rows={2} /></Campo>
        </FormAccion>
      </Tarjeta>
    </>
  );
}
