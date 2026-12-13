import { db } from "@/lib/db";
import { requerirUsuario, ROLES_CAJA } from "@/lib/auth";
import { cajaAbierta } from "@/lib/consultas";
import { resumenCaja } from "@/lib/caja";
import { FormAccion } from "@/components/form-accion";
import { Campo, Etiqueta, Input, Select, Tabla, Tarjeta, Titulo } from "@/components/ui";
import { ETIQUETA_MEDIO, fechaHora, hora, pesos } from "@/lib/formato";
import { abrirCaja, anularMovimiento, cerrarCaja, registrarMovimiento } from "./acciones";

const CATEGORIAS_GASTO = ["Insumos", "Laboratorio", "Alquiler", "Servicios (luz, internet)", "Sueldos", "Limpieza", "Retiro de efectivo", "Otros"];

export default async function CajaPage() {
  const u = await requerirUsuario(ROLES_CAJA);
  const caja = await cajaAbierta(u.consultorioId);
  const historial = await db.cajaSesion.findMany({
    where: { consultorioId: u.consultorioId, cerradaEn: { not: null } },
    orderBy: { abiertaEn: "desc" },
    take: 10,
    include: { abiertaPor: true, cerradaPor: true },
  });
  const resumenes = await Promise.all(historial.map((c) => resumenCaja(c.id)));

  return (
    <>
      <Titulo>Caja</Titulo>
      {!caja ? (
        <Tarjeta titulo="La caja está cerrada" className="max-w-md">
          <FormAccion accion={abrirCaja} textoBoton="Abrir caja">
            <Campo label="Efectivo inicial en el cajón ($)"><Input name="saldoInicial" type="number" min={0} step="0.01" defaultValue={0} required /></Campo>
          </FormAccion>
        </Tarjeta>
      ) : (
        <CajaAbierta cajaId={caja.id} abiertaEn={caja.abiertaEn} saldoInicial={Number(caja.saldoInicial)} esAdmin={u.rol === "admin"} />
      )}

      <Tarjeta titulo="Cierres anteriores" className="mt-6">
        <Tabla cabecera={["Apertura", "Cierre", "Ingresos", "Egresos", "Efectivo esperado", "Contado", "Diferencia"]} vacio="Todavía no hay cierres.">
          {historial.map((c, i) => {
            const r = resumenes[i];
            const dif = Number(c.efectivoContado ?? 0) - r.efectivoEsperado;
            return (
              <tr key={c.id}>
                <td className="px-3 py-2">{fechaHora(c.abiertaEn)}<p className="text-xs text-slate-500">{c.abiertaPor.nombre}</p></td>
                <td className="px-3 py-2">{fechaHora(c.cerradaEn)}<p className="text-xs text-slate-500">{c.cerradaPor?.nombre}</p></td>
                <td className="px-3 py-2">{pesos(r.ingresos)}</td>
                <td className="px-3 py-2">{pesos(r.egresos)}</td>
                <td className="px-3 py-2">{pesos(r.efectivoEsperado)}</td>
                <td className="px-3 py-2">{pesos(c.efectivoContado)}</td>
                <td className={`px-3 py-2 font-medium ${Math.abs(dif) < 0.01 ? "text-emerald-700" : "text-rose-700"}`}>{pesos(dif)}</td>
              </tr>
            );
          })}
        </Tabla>
      </Tarjeta>
    </>
  );
}

async function CajaAbierta({ cajaId, abiertaEn, saldoInicial, esAdmin }: { cajaId: string; abiertaEn: Date; saldoInicial: number; esAdmin: boolean }) {
  const [r, movimientos] = await Promise.all([
    resumenCaja(cajaId),
    db.movimientoCaja.findMany({ where: { cajaSesionId: cajaId }, orderBy: { registradoEn: "desc" }, include: { registradoPor: true, pago: { include: { paciente: true } } } }),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <Tarjeta><p className="text-xs text-slate-500">Abierta</p><p className="text-lg font-semibold">{fechaHora(abiertaEn)}</p><p className="text-xs text-slate-500">Inicial {pesos(saldoInicial)}</p></Tarjeta>
        <Tarjeta><p className="text-xs text-slate-500">Ingresos</p><p className="text-xl font-semibold text-emerald-700">{pesos(r.ingresos)}</p></Tarjeta>
        <Tarjeta><p className="text-xs text-slate-500">Egresos</p><p className="text-xl font-semibold text-rose-700">{pesos(r.egresos)}</p></Tarjeta>
        <Tarjeta><p className="text-xs text-slate-500">Efectivo que debería haber</p><p className="text-xl font-semibold">{pesos(r.efectivoEsperado)}</p></Tarjeta>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-4">
          <Tarjeta titulo="Por medio de pago">
            <Tabla cabecera={["Medio", "Ingresos", "Egresos", "Neto"]} vacio="Sin movimientos.">
              {Object.entries(r.porMedio).map(([medio, m]) => (
                <tr key={medio}>
                  <td className="px-3 py-2">{ETIQUETA_MEDIO[medio]}</td>
                  <td className="px-3 py-2">{pesos(m.ingresos)}</td>
                  <td className="px-3 py-2">{pesos(m.egresos)}</td>
                  <td className="px-3 py-2 font-medium">{pesos(m.ingresos - m.egresos)}</td>
                </tr>
              ))}
            </Tabla>
          </Tarjeta>
          <Tarjeta titulo="Movimientos">
            <Tabla cabecera={["Hora", "Concepto", "Medio", "Monto", ""]} vacio="Sin movimientos.">
              {movimientos.map((m) => (
                <tr key={m.id} className={m.anulado ? "text-slate-400 line-through" : ""}>
                  <td className="px-3 py-2">{hora(m.registradoEn)}</td>
                  <td className="px-3 py-2">{m.concepto}{m.categoria && <span className="text-xs text-slate-500"> · {m.categoria}</span>}<p className="text-xs text-slate-500">{m.registradoPor?.nombre}</p></td>
                  <td className="px-3 py-2">{ETIQUETA_MEDIO[m.medio]}</td>
                  <td className={`px-3 py-2 font-medium ${m.tipo === "ingreso" ? "text-emerald-700" : "text-rose-700"}`}>{m.tipo === "egreso" ? "−" : ""}{pesos(m.monto)}</td>
                  <td className="px-3 py-2 text-right">
                    {m.anulado ? <Etiqueta>Anulado</Etiqueta> : esAdmin && (
                      <form action={anularMovimiento.bind(null, m.id)}><button className="text-xs text-rose-600 hover:underline">Anular</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </Tabla>
          </Tarjeta>
        </div>
        <div className="flex flex-col gap-4">
          <Tarjeta titulo="Registrar gasto o ingreso">
            <p className="mb-3 text-xs text-slate-500">Los cobros a pacientes se registran desde la ficha del paciente, para que impacten en su cuenta.</p>
            <FormAccion accion={registrarMovimiento} textoBoton="Registrar">
              <Campo label="Tipo">
                <Select name="tipo" defaultValue="egreso"><option value="egreso">Gasto (egreso)</option><option value="ingreso">Otro ingreso</option></Select>
              </Campo>
              <Campo label="Concepto"><Input name="concepto" required /></Campo>
              <Campo label="Categoría">
                <Select name="categoria" defaultValue="">
                  <option value="">—</option>
                  {CATEGORIAS_GASTO.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Campo>
              <Campo label="Monto ($)"><Input name="monto" type="number" min={0} step="0.01" required /></Campo>
              <Campo label="Medio">
                <Select name="medio" defaultValue="efectivo">
                  {Object.entries(ETIQUETA_MEDIO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Campo>
            </FormAccion>
          </Tarjeta>
          <Tarjeta titulo="Cerrar caja">
            <FormAccion accion={cerrarCaja} textoBoton="Cerrar caja" botonVariante="peligro">
              <Campo label="Efectivo contado ($)" ayuda={`Debería haber ${pesos(r.efectivoEsperado)}`}><Input name="efectivoContado" type="number" min={0} step="0.01" required /></Campo>
              <Campo label="Observaciones"><Input name="observaciones" /></Campo>
            </FormAccion>
          </Tarjeta>
        </div>
      </div>
    </div>
  );
}
