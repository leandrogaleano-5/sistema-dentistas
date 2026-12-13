import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario, ROLES_CAJA } from "@/lib/auth";
import { cajaAbierta } from "@/lib/consultas";
import { resumenCaja } from "@/lib/caja";
import { BotonLink, COLOR_ESTADO_TURNO, Etiqueta, Tabla, Tarjeta, Titulo } from "@/components/ui";
import { diaLargo, ETIQUETA_ESTADO_TURNO, hora, inicioDelDia, isoDia, pesos, sumarDias } from "@/lib/formato";

export default async function Inicio() {
  const u = await requerirUsuario();
  const hoy = isoDia();
  const desde = inicioDelDia(hoy);
  const hasta = inicioDelDia(sumarDias(hoy, 1));
  const inicioMes = inicioDelDia(`${hoy.slice(0, 7)}-01`);
  const soloMios = u.rol === "profesional" && u.profesionalId;

  const [turnos, nuevosMes, caja] = await Promise.all([
    db.turno.findMany({
      where: { consultorioId: u.consultorioId, inicio: { gte: desde, lt: hasta }, estado: { not: "cancelado" }, ...(soloMios ? { profesionalId: u.profesionalId! } : {}) },
      include: { paciente: true, profesional: true, servicio: true, box: true },
      orderBy: { inicio: "asc" },
    }),
    db.paciente.count({ where: { consultorioId: u.consultorioId, creadoEn: { gte: inicioMes } } }),
    ROLES_CAJA.includes(u.rol) ? cajaAbierta(u.consultorioId) : Promise.resolve(null),
  ]);
  const resumen = caja ? await resumenCaja(caja.id) : null;
  const pendientesConfirmar = turnos.filter((t) => t.estado === "reservado").length;
  const enSala = turnos.filter((t) => t.estado === "en_sala").length;

  return (
    <>
      <Titulo accion={<BotonLink href="/agenda/nuevo">Nuevo turno</BotonLink>}>
        Hola, {u.nombre.split(" ")[0]} <span className="text-base font-normal text-slate-500">· {diaLargo(new Date())}</span>
      </Titulo>
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Tarjeta><p className="text-xs text-slate-500">{soloMios ? "Tus turnos de hoy" : "Turnos de hoy"}</p><p className="text-2xl font-semibold">{turnos.length}</p></Tarjeta>
        <Tarjeta><p className="text-xs text-slate-500">Sin confirmar</p><p className={`text-2xl font-semibold ${pendientesConfirmar ? "text-amber-600" : ""}`}>{pendientesConfirmar}</p></Tarjeta>
        <Tarjeta><p className="text-xs text-slate-500">En sala de espera</p><p className="text-2xl font-semibold">{enSala}</p></Tarjeta>
        {ROLES_CAJA.includes(u.rol) ? (
          <Tarjeta>
            <p className="text-xs text-slate-500">Caja</p>
            {resumen ? <p className="text-2xl font-semibold text-emerald-700">{pesos(resumen.ingresos - resumen.egresos)}</p> : <Link href="/caja" className="text-sm font-medium text-amber-700 hover:underline">Cerrada · abrir</Link>}
          </Tarjeta>
        ) : (
          <Tarjeta><p className="text-xs text-slate-500">Pacientes nuevos este mes</p><p className="text-2xl font-semibold">{nuevosMes}</p></Tarjeta>
        )}
      </div>
      <Tarjeta titulo="Turnos de hoy">
        <Tabla cabecera={["Hora", "Paciente", "Profesional", "Servicio", "Box", "Estado"]} vacio="No hay turnos para hoy.">
          {turnos.map((t) => (
            <tr key={t.id} className="hover:bg-slate-50">
              <td className="px-3 py-2 font-medium"><Link href={`/agenda/turno/${t.id}`} className="text-teal-700 hover:underline">{hora(t.inicio)}</Link></td>
              <td className="px-3 py-2"><Link href={`/pacientes/${t.pacienteId}`} className="hover:underline">{t.paciente.apellido}, {t.paciente.nombre}</Link>{t.esPrimeraVez && <> <Etiqueta color="ambar">1ª vez</Etiqueta></>}</td>
              <td className="px-3 py-2">{t.profesional.nombre} {t.profesional.apellido}</td>
              <td className="px-3 py-2">{t.servicio?.nombre ?? t.motivo}</td>
              <td className="px-3 py-2">{t.box?.nombre}</td>
              <td className="px-3 py-2"><Etiqueta color={COLOR_ESTADO_TURNO[t.estado]}>{ETIQUETA_ESTADO_TURNO[t.estado]}</Etiqueta></td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
    </>
  );
}
