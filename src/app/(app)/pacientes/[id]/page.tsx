import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { puedeVerClinica, requerirUsuario, ROLES_CAJA } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { saldoPaciente } from "@/lib/consultas";
import { FormAccion } from "@/components/form-accion";
import { BotonLink, Campo, COLOR_ESTADO_TURNO, Etiqueta, Input, Select, Tabla, Tarjeta } from "@/components/ui";
import {
  edad, ETIQUETA_CARA, ETIQUETA_ESTADO_TURNO, ETIQUETA_MEDIO, ETIQUETA_TIPO_ARCHIVO, fecha, fechaHora, fechaSola, pesos,
} from "@/lib/formato";
import { anularPago, registrarPago, subirArchivo } from "./acciones";

type Tab = "historia" | "turnos" | "archivos" | "cuenta";

export default async function FichaPaciente({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: Tab }> }) {
  const u = await requerirUsuario();
  const { id } = await params;
  const clinico = puedeVerClinica(u.rol);
  const tabs: { id: Tab; texto: string }[] = [
    ...(clinico ? [{ id: "historia" as Tab, texto: "Historia clínica" }] : []),
    { id: "turnos", texto: "Turnos" },
    ...(clinico ? [{ id: "archivos" as Tab, texto: "Archivos" }] : []),
    { id: "cuenta", texto: "Cuenta corriente" },
  ];
  const pedido = (await searchParams).tab;
  const tab: Tab = tabs.some((t) => t.id === pedido) ? pedido! : tabs[0].id;

  const p = await db.paciente.findFirst({
    where: { id, consultorioId: u.consultorioId },
    include: { obraSocial: true, profesionalCabecera: true },
  });
  if (!p) notFound();
  const saldo = await saldoPaciente(p.id);
  if (clinico && tab === "historia") await auditar(u.usuarioId, "paciente", p.id, "ver", { seccion: "historia" });

  const whatsapp = p.telefono?.startsWith("+") ? `https://wa.me/${p.telefono.replace(/\D/g, "")}` : null;
  const años = edad(p.fechaNacimiento);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{p.apellido}, {p.nombre}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {[p.dni && `DNI ${p.dni}`, años !== null && `${años} años`, p.obraSocial ? `${p.obraSocial.nombre}${p.nroAfiliado ? ` · ${p.nroAfiliado}` : ""}${p.planCobertura ? ` · ${p.planCobertura}` : ""}` : "Particular"]
              .filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {p.telefono && (whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer" className="text-teal-700 hover:underline">{p.telefono} (WhatsApp)</a> : p.telefono)}
            {p.email && <> · {p.email}</>}
            {p.profesionalCabecera && <> · Cabecera: {p.profesionalCabecera.nombre} {p.profesionalCabecera.apellido}</>}
          </p>
        </div>
        <div className="flex gap-2">
          <BotonLink href={`/agenda/nuevo?paciente=${p.id}`}>Dar turno</BotonLink>
          {clinico && <BotonLink href={`/pacientes/${p.id}/atencion`} variante="secundario">Registrar atención</BotonLink>}
          <BotonLink href={`/pacientes/${p.id}/editar`} variante="secundario">Editar</BotonLink>
        </div>
      </div>

      {p.alergias && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span className="font-semibold">Alergias:</span> {p.alergias}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Tarjeta><p className="text-xs text-slate-500">Tratamientos a su cargo</p><p className="text-xl font-semibold">{pesos(saldo.totalPrestaciones)}</p></Tarjeta>
        <Tarjeta><p className="text-xs text-slate-500">Pagado</p><p className="text-xl font-semibold">{pesos(saldo.totalPagado)}</p></Tarjeta>
        <Tarjeta>
          <p className="text-xs text-slate-500">{saldo.saldo > 0 ? "Debe" : saldo.saldo < 0 ? "Saldo a favor" : "Saldo"}</p>
          <p className={`text-xl font-semibold ${saldo.saldo > 0 ? "text-rose-700" : "text-emerald-700"}`}>{pesos(Math.abs(saldo.saldo))}</p>
        </Tarjeta>
      </div>

      <nav className="flex gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <Link key={t.id} href={`?tab=${t.id}`} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? "border-teal-600 text-teal-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            {t.texto}
          </Link>
        ))}
      </nav>

      {tab === "historia" && clinico && <Historia pacienteId={p.id} antecedentes={p.antecedentes} />}
      {tab === "turnos" && <Turnos pacienteId={p.id} />}
      {tab === "archivos" && clinico && <Archivos pacienteId={p.id} />}
      {tab === "cuenta" && <Cuenta pacienteId={p.id} puedeCobrar={ROLES_CAJA.includes(u.rol)} esAdmin={u.rol === "admin"} />}
    </div>
  );
}

async function Historia({ pacienteId, antecedentes }: { pacienteId: string; antecedentes: string | null }) {
  const atenciones = await db.atencion.findMany({
    where: { pacienteId },
    orderBy: { fecha: "desc" },
    include: { profesional: true, prestaciones: { include: { servicio: true } } },
  });
  return (
    <div className="flex flex-col gap-4">
      {antecedentes && <Tarjeta titulo="Antecedentes y medicación"><p className="whitespace-pre-wrap text-sm">{antecedentes}</p></Tarjeta>}
      {atenciones.length === 0 && <p className="text-sm text-slate-500">Todavía no hay atenciones registradas.</p>}
      {atenciones.map((a) => (
        <Tarjeta key={a.id}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold">{fechaHora(a.fecha)}</p>
            <p className="text-sm text-slate-500">{a.profesional.nombre} {a.profesional.apellido}</p>
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
            {a.motivoConsulta && <><dt className="text-slate-500">Motivo</dt><dd>{a.motivoConsulta}</dd></>}
            {a.diagnostico && <><dt className="text-slate-500">Diagnóstico</dt><dd>{a.diagnostico}</dd></>}
            {a.evolucion && <><dt className="text-slate-500">Evolución</dt><dd className="whitespace-pre-wrap">{a.evolucion}</dd></>}
            {a.indicaciones && <><dt className="text-slate-500">Indicaciones</dt><dd className="whitespace-pre-wrap">{a.indicaciones}</dd></>}
            {a.proximoControl && <><dt className="text-slate-500">Próximo control</dt><dd>{fechaSola(a.proximoControl)}</dd></>}
          </dl>
          {a.prestaciones.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1 border-t border-slate-100 pt-3 text-sm">
              {a.prestaciones.map((pr) => (
                <li key={pr.id} className="flex justify-between gap-4">
                  <span>{pr.servicio.nombre}{pr.pieza && ` · pieza ${pr.pieza}`}{pr.cara && ` · ${ETIQUETA_CARA[pr.cara]}`}</span>
                  <span className="text-slate-600">{pesos(pr.precio)}{Number(pr.aCargoObraSocial) > 0 && ` (OS ${pesos(pr.aCargoObraSocial)})`}</span>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      ))}
    </div>
  );
}

async function Turnos({ pacienteId }: { pacienteId: string }) {
  const turnos = await db.turno.findMany({
    where: { pacienteId },
    orderBy: { inicio: "desc" },
    take: 50,
    include: { profesional: true, servicio: true, box: true },
  });
  const ausentes = turnos.filter((t) => t.estado === "ausente").length;
  return (
    <Tarjeta titulo={ausentes > 0 ? `Turnos · ${ausentes} ausencia${ausentes > 1 ? "s" : ""}` : "Turnos"}>
      <Tabla cabecera={["Fecha", "Profesional", "Servicio", "Box", "Estado"]} vacio="No tiene turnos.">
        {turnos.map((t) => (
          <tr key={t.id}>
            <td className="px-3 py-2">{fechaHora(t.inicio)}</td>
            <td className="px-3 py-2">{t.profesional.nombre} {t.profesional.apellido}</td>
            <td className="px-3 py-2">{t.servicio?.nombre ?? t.motivo}</td>
            <td className="px-3 py-2">{t.box?.nombre}</td>
            <td className="px-3 py-2"><Etiqueta color={COLOR_ESTADO_TURNO[t.estado]}>{ETIQUETA_ESTADO_TURNO[t.estado]}</Etiqueta></td>
          </tr>
        ))}
      </Tabla>
    </Tarjeta>
  );
}

async function Archivos({ pacienteId }: { pacienteId: string }) {
  const archivos = await db.archivo.findMany({ where: { pacienteId }, orderBy: { subidoEn: "desc" }, include: { subidoPor: true } });
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <Tarjeta titulo="Archivos">
        <Tabla cabecera={["Archivo", "Tipo", "Pieza", "Subido", "Tamaño"]} vacio="No hay archivos.">
          {archivos.map((a) => (
            <tr key={a.id}>
              <td className="px-3 py-2">
                <a href={`/api/archivos/${a.id}`} target="_blank" className="font-medium text-teal-700 hover:underline">{a.nombreOriginal}</a>
                {a.descripcion && <p className="text-xs text-slate-500">{a.descripcion}</p>}
              </td>
              <td className="px-3 py-2">{ETIQUETA_TIPO_ARCHIVO[a.tipo]}</td>
              <td className="px-3 py-2">{a.pieza}</td>
              <td className="px-3 py-2">{fecha(a.subidoEn)}{a.subidoPor && <span className="text-xs text-slate-500"> · {a.subidoPor.nombre}</span>}</td>
              <td className="px-3 py-2">{(a.tamanoBytes / 1024 / 1024).toFixed(1)} MB</td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Subir archivo">
        <FormAccion accion={subirArchivo.bind(null, pacienteId)} textoBoton="Subir">
          <Input type="file" name="archivo" required accept="image/*,application/pdf,.dcm" />
          <Campo label="Tipo">
            <Select name="tipo" defaultValue="radiografia">
              {Object.entries(ETIQUETA_TIPO_ARCHIVO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Campo>
          <Campo label="Pieza (opcional)" ayuda="Numeración FDI, 11 a 85"><Input name="pieza" inputMode="numeric" /></Campo>
          <Campo label="Descripción"><Input name="descripcion" /></Campo>
        </FormAccion>
      </Tarjeta>
    </div>
  );
}

async function Cuenta({ pacienteId, puedeCobrar, esAdmin }: { pacienteId: string; puedeCobrar: boolean; esAdmin: boolean }) {
  const [prestaciones, pagos] = await Promise.all([
    db.prestacionRealizada.findMany({ where: { atencion: { pacienteId } }, include: { servicio: true, atencion: true } }),
    db.pago.findMany({ where: { pacienteId } }),
  ]);
  const movimientos = [
    ...prestaciones.map((p) => ({ id: p.id, fecha: p.atencion.fecha, detalle: `${p.servicio.nombre}${p.pieza ? ` · pieza ${p.pieza}` : ""}`, cargo: Number(p.aCargoPaciente), pago: 0, anulado: false, esPago: false })),
    ...pagos.map((p) => ({ id: p.id, fecha: p.fecha, detalle: `Pago · ${ETIQUETA_MEDIO[p.medio]}${p.referencia ? ` · ${p.referencia}` : ""}`, cargo: 0, pago: Number(p.monto), anulado: p.anulado, esPago: true })),
  ].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <Tarjeta titulo="Movimientos">
        <Tabla cabecera={["Fecha", "Detalle", "Cargo", "Pago", ""]} vacio="Sin movimientos.">
          {movimientos.map((m) => (
            <tr key={m.id} className={m.anulado ? "text-slate-400 line-through" : ""}>
              <td className="px-3 py-2">{fecha(m.fecha)}</td>
              <td className="px-3 py-2">{m.detalle}</td>
              <td className="px-3 py-2">{m.cargo ? pesos(m.cargo) : ""}</td>
              <td className="px-3 py-2">{m.pago ? pesos(m.pago) : ""}</td>
              <td className="px-3 py-2 text-right">
                {esAdmin && m.esPago && !m.anulado && (
                  <form action={anularPago.bind(null, pacienteId, m.id)}>
                    <button className="text-xs text-rose-600 hover:underline">Anular</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
      {puedeCobrar && (
        <Tarjeta titulo="Registrar pago">
          <FormAccion accion={registrarPago.bind(null, pacienteId)} textoBoton="Cobrar">
            <Campo label="Monto ($)"><Input name="monto" type="number" step="0.01" min="0" required /></Campo>
            <Campo label="Medio de pago">
              <Select name="medio" defaultValue="efectivo">
                {Object.entries(ETIQUETA_MEDIO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Campo>
            <Campo label="Referencia" ayuda="Nº de operación, últimos 4 de la tarjeta…"><Input name="referencia" /></Campo>
          </FormAccion>
        </Tarjeta>
      )}
    </div>
  );
}
