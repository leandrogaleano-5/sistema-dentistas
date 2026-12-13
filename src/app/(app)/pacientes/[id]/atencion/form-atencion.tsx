"use client";
import { useState } from "react";
import { FormAccion } from "@/components/form-accion";
import { Boton, Campo, Input, Select, Textarea } from "@/components/ui";
import { ETIQUETA_CARA, pesos } from "@/lib/formato";
import { registrarAtencion } from "../acciones";

type Servicio = { id: string; nombre: string; precio: number; requierePieza: boolean; categoria: string | null };
type Fila = { clave: number; servicioId: string; pieza: string; cara: string; precio: number; aCargoObraSocial: number; nroAutorizacion: string };

export function FormAtencion(props: {
  pacienteId: string;
  profesionales: { id: string; nombre: string }[];
  profesionalPorDefecto?: string;
  servicios: Servicio[];
  cobertura: Record<string, { cubierto: number; copago: number }>;
  turnos: { id: string; texto: string; motivo: string; profesionalId: string; servicioId: string | null }[];
  turnoInicial?: string;
  hoy: string;
}) {
  const [filas, setFilas] = useState<Fila[]>([]);
  const [contador, setContador] = useState(1);
  const [turnoId, setTurnoId] = useState(props.turnoInicial ?? props.turnos[0]?.id ?? "");
  const turno = props.turnos.find((t) => t.id === turnoId);
  const [profesionalId, setProfesionalId] = useState(turno?.profesionalId ?? props.profesionalPorDefecto ?? "");

  function precioPara(servicioId: string) {
    const s = props.servicios.find((x) => x.id === servicioId);
    const c = props.cobertura[servicioId];
    if (c) return { precio: c.cubierto + c.copago, aCargoObraSocial: c.cubierto };
    return { precio: s?.precio ?? 0, aCargoObraSocial: 0 };
  }

  function agregar() {
    // La primera prestación propone el servicio del turno; las siguientes, el último usado.
    const sugerido = filas.at(-1)?.servicioId ?? turno?.servicioId;
    const s = props.servicios.find((x) => x.id === sugerido) ?? props.servicios[0];
    if (!s) return;
    setFilas([...filas, { clave: contador, servicioId: s.id, pieza: "", cara: "", nroAutorizacion: "", ...precioPara(s.id) }]);
    setContador(contador + 1);
  }

  function cambiar(clave: number, cambios: Partial<Fila>) {
    setFilas(filas.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
  }

  const total = filas.reduce((a, f) => a + f.precio, 0);
  const totalOS = filas.reduce((a, f) => a + f.aCargoObraSocial, 0);
  const payload = JSON.stringify(
    filas.map((f) => ({
      servicioId: f.servicioId,
      pieza: f.pieza ? Number(f.pieza) : null,
      cara: f.cara || null,
      precio: f.precio,
      aCargoObraSocial: f.aCargoObraSocial,
      nroAutorizacion: f.nroAutorizacion || null,
    })),
  );

  return (
    <FormAccion accion={registrarAtencion.bind(null, props.pacienteId)} textoBoton="Guardar atención">
      <input type="hidden" name="prestaciones" value={payload} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo label="Profesional *">
          <Select name="profesionalId" required value={profesionalId} onChange={(e) => setProfesionalId(e.target.value)}>
            <option value="" disabled>Elegí…</option>
            {props.profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </Select>
        </Campo>
        <Campo label="Turno asociado">
          <Select name="turnoId" value={turnoId} onChange={(e) => {
            setTurnoId(e.target.value);
            const t = props.turnos.find((x) => x.id === e.target.value);
            if (t) setProfesionalId(t.profesionalId);
          }}>
            <option value="">Sin turno</option>
            {props.turnos.map((t) => <option key={t.id} value={t.id}>{t.texto}</option>)}
          </Select>
        </Campo>
        <Campo label="Próximo control"><Input type="date" name="proximoControl" min={props.hoy} /></Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Motivo de consulta"><Input name="motivoConsulta" key={turnoId} defaultValue={turno?.motivo} /></Campo>
        <Campo label="Diagnóstico"><Input name="diagnostico" /></Campo>
      </div>
      <Campo label="Evolución *" ayuda="Qué se hizo y qué se observó. Una vez guardada no se puede modificar."><Textarea name="evolucion" rows={5} required /></Campo>
      <Campo label="Indicaciones al paciente"><Textarea name="indicaciones" /></Campo>

      <div className="rounded-lg border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
          <p className="text-sm font-semibold">Prestaciones realizadas</p>
          <Boton type="button" variante="secundario" onClick={agregar}>+ Agregar prestación</Boton>
        </div>
        {filas.length === 0 && <p className="px-4 py-4 text-sm text-slate-500">Sin prestaciones (por ejemplo, una consulta sin cargo).</p>}
        {filas.map((f) => {
          const s = props.servicios.find((x) => x.id === f.servicioId);
          return (
            <div key={f.clave} className="grid items-end gap-3 border-b border-slate-100 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <Campo label="Servicio">
                <Select value={f.servicioId} onChange={(e) => cambiar(f.clave, { servicioId: e.target.value, ...precioPara(e.target.value) })}>
                  {props.servicios.map((x) => <option key={x.id} value={x.id}>{x.categoria ? `${x.categoria} · ` : ""}{x.nombre}</option>)}
                </Select>
              </Campo>
              <Campo label={s?.requierePieza ? "Pieza *" : "Pieza"}>
                <Input value={f.pieza} required={s?.requierePieza} inputMode="numeric" placeholder="11–85" onChange={(e) => cambiar(f.clave, { pieza: e.target.value })} />
              </Campo>
              <Campo label="Cara">
                <Select value={f.cara} onChange={(e) => cambiar(f.clave, { cara: e.target.value })}>
                  <option value="">—</option>
                  {Object.entries(ETIQUETA_CARA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Campo>
              <Campo label="Precio ($)">
                <Input type="number" min="0" step="0.01" value={f.precio} onChange={(e) => cambiar(f.clave, { precio: Number(e.target.value) })} />
              </Campo>
              <Campo label="Cubre OS ($)">
                <Input type="number" min="0" step="0.01" value={f.aCargoObraSocial} onChange={(e) => cambiar(f.clave, { aCargoObraSocial: Number(e.target.value) })} />
              </Campo>
              <Campo label="Autorización">
                <Input value={f.nroAutorizacion} onChange={(e) => cambiar(f.clave, { nroAutorizacion: e.target.value })} />
              </Campo>
              <button type="button" className="pb-2 text-sm text-rose-600 hover:underline" onClick={() => setFilas(filas.filter((x) => x.clave !== f.clave))}>Quitar</button>
            </div>
          );
        })}
        {filas.length > 0 && (
          <p className="px-4 py-3 text-right text-sm">
            Total {pesos(total)} · Obra social {pesos(totalOS)} · <span className="font-semibold">Paciente {pesos(total - totalOS)}</span>
          </p>
        )}
      </div>
    </FormAccion>
  );
}
