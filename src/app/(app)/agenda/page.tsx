import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { BotonLink, COLOR_ESTADO_TURNO, Etiqueta, Input, Tarjeta, Titulo } from "@/components/ui";
import { diaLargo, diaSemana, ETIQUETA_ESTADO_TURNO, hora, inicioDelDia, instanteLocal, isoDia, sumarDias } from "@/lib/formato";
import { irADia } from "./acciones";

const HORA_INICIO = 8;
const HORA_FIN = 21;
const PX_POR_MIN = 1.2; // 30 min = 36 px

function minutosDesdeInicio(d: Date, dia: string) {
  return (d.getTime() - instanteLocal(dia, `${String(HORA_INICIO).padStart(2, "0")}:00`).getTime()) / 60000;
}
const aMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)) - HORA_INICIO * 60;

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ dia?: string; prof?: string }> }) {
  const u = await requerirUsuario();
  const sp = await searchParams;
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(sp.dia ?? "") ? sp.dia! : isoDia();
  const desde = inicioDelDia(dia);
  const hasta = inicioDelDia(sumarDias(dia, 1));

  const [profesionales, turnos, bloqueos] = await Promise.all([
    db.profesional.findMany({
      where: { consultorioId: u.consultorioId, activo: true, ...(sp.prof ? { id: sp.prof } : {}) },
      orderBy: { apellido: "asc" },
      include: { horarios: { where: { diaSemana: diaSemana(dia) }, include: { box: true } } },
    }),
    db.turno.findMany({
      where: { consultorioId: u.consultorioId, inicio: { gte: desde, lt: hasta }, estado: { not: "cancelado" } },
      include: { paciente: true, servicio: true, box: true },
      orderBy: { inicio: "asc" },
    }),
    db.bloqueoAgenda.findMany({ where: { desde: { lt: hasta }, hasta: { gt: desde } } }),
  ]);

  const alto = (HORA_FIN - HORA_INICIO) * 60 * PX_POR_MIN;
  const horas = Array.from({ length: HORA_FIN - HORA_INICIO }, (_, i) => HORA_INICIO + i);
  const esHoy = dia === isoDia();
  const ahoraMin = esHoy ? minutosDesdeInicio(new Date(), dia) : -1;

  return (
    <>
      <Titulo accion={<BotonLink href={`/agenda/nuevo?dia=${dia}`}>Nuevo turno</BotonLink>}>Agenda</Titulo>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <BotonLink variante="secundario" href={`/agenda?dia=${sumarDias(dia, -1)}`}>←</BotonLink>
        <BotonLink variante="secundario" href={`/agenda?dia=${isoDia()}`}>Hoy</BotonLink>
        <BotonLink variante="secundario" href={`/agenda?dia=${sumarDias(dia, 1)}`}>→</BotonLink>
        <form action={irADia} className="flex gap-2">
          <Input type="date" name="dia" defaultValue={dia} />
          <button className="text-sm font-medium text-teal-700">Ir</button>
        </form>
        <p className="ml-2 text-lg font-medium first-letter:uppercase">{diaLargo(instanteLocal(dia, "12:00"))}</p>
        <p className="ml-auto text-sm text-slate-500">{turnos.length} turno{turnos.length === 1 ? "" : "s"}</p>
      </div>

      {profesionales.length === 0 ? (
        <Tarjeta><p className="text-sm text-slate-500">No hay profesionales cargados. Agregalos en Configuración.</p></Tarjeta>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className="flex min-w-max">
            <div className="w-14 shrink-0 border-r border-slate-200">
              <div className="h-12 border-b border-slate-200" />
              <div className="relative" style={{ height: alto }}>
                {horas.map((h) => (
                  <span key={h} className="absolute right-2 -translate-y-2 text-xs text-slate-400" style={{ top: (h - HORA_INICIO) * 60 * PX_POR_MIN }}>{h}:00</span>
                ))}
              </div>
            </div>
            {profesionales.map((p) => {
              const propios = turnos.filter((t) => t.profesionalId === p.id);
              const susBloqueos = bloqueos.filter((b) => b.profesionalId === null || b.profesionalId === p.id);
              return (
                <div key={p.id} className="w-56 shrink-0 border-r border-slate-200 last:border-r-0">
                  <div className="flex h-12 flex-col justify-center border-b border-slate-200 px-3" style={{ borderTop: `3px solid ${p.colorAgenda}` }}>
                    <p className="truncate text-sm font-semibold">{p.nombre} {p.apellido}</p>
                    <p className="truncate text-xs text-slate-500">
                      {p.horarios.length ? p.horarios.map((h) => `${h.horaDesde}–${h.horaHasta}${h.box ? ` ${h.box.nombre}` : ""}`).join(", ") : "No atiende este día"}
                    </p>
                  </div>
                  <div className="relative bg-slate-100" style={{ height: alto }}>
                    {/* franjas en las que atiende */}
                    {p.horarios.map((h) => (
                      <Link
                        key={h.id}
                        href={`/agenda/nuevo?dia=${dia}&profesional=${p.id}`}
                        className="absolute inset-x-0 bg-white"
                        style={{ top: aMin(h.horaDesde) * PX_POR_MIN, height: (aMin(h.horaHasta) - aMin(h.horaDesde)) * PX_POR_MIN }}
                        title="Dar turno"
                      />
                    ))}
                    {horas.map((h) => (
                      <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-slate-200" style={{ top: (h - HORA_INICIO) * 60 * PX_POR_MIN }} />
                    ))}
                    {susBloqueos.map((b) => {
                      const top = Math.max(0, minutosDesdeInicio(b.desde, dia));
                      const fin = Math.min((HORA_FIN - HORA_INICIO) * 60, minutosDesdeInicio(b.hasta, dia));
                      return (
                        <div key={b.id} className="absolute inset-x-0 flex items-start bg-[repeating-linear-gradient(45deg,#e2e8f0,#e2e8f0_6px,#f1f5f9_6px,#f1f5f9_12px)] p-1 text-xs text-slate-600" style={{ top: top * PX_POR_MIN, height: (fin - top) * PX_POR_MIN }}>
                          Bloqueado{b.motivo ? `: ${b.motivo}` : ""}
                        </div>
                      );
                    })}
                    {propios.map((t) => {
                      const top = minutosDesdeInicio(t.inicio, dia);
                      const dur = (t.fin.getTime() - t.inicio.getTime()) / 60000;
                      return (
                        <Link
                          key={t.id}
                          href={`/agenda/turno/${t.id}`}
                          className={`absolute inset-x-1 overflow-hidden rounded-md border-l-4 bg-white px-2 py-1 text-xs shadow-sm ring-1 ring-slate-200 hover:ring-teal-400 ${t.estado === "ausente" ? "opacity-50" : ""}`}
                          style={{ top: top * PX_POR_MIN, height: Math.max(dur * PX_POR_MIN - 2, 18), borderLeftColor: p.colorAgenda }}
                        >
                          <p className="truncate font-semibold">{hora(t.inicio)} {t.paciente.apellido}, {t.paciente.nombre}</p>
                          <p className="truncate text-slate-500">{t.servicio?.nombre ?? t.motivo}{t.box ? ` · ${t.box.nombre}` : ""}</p>
                          <div className="mt-0.5 flex gap-1">
                            <Etiqueta color={COLOR_ESTADO_TURNO[t.estado]}>{ETIQUETA_ESTADO_TURNO[t.estado]}</Etiqueta>
                            {t.esPrimeraVez && <Etiqueta color="ambar">1ª vez</Etiqueta>}
                          </div>
                        </Link>
                      );
                    })}
                    {ahoraMin >= 0 && ahoraMin <= (HORA_FIN - HORA_INICIO) * 60 && (
                      <div className="pointer-events-none absolute inset-x-0 border-t-2 border-rose-500" style={{ top: ahoraMin * PX_POR_MIN }} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Las franjas blancas son los horarios de atención. Hacé clic en una para dar un turno, o en un turno para confirmarlo, marcarlo o reprogramarlo.</p>
    </>
  );
}
