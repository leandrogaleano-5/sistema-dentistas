import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { opcionesObrasSociales } from "@/lib/consultas";
import { FormAccion } from "@/components/form-accion";
import { Campo, Input, Select, Tabla, Tarjeta, Titulo } from "@/components/ui";
import { fechaSola, isoDia, pesos } from "@/lib/formato";
import { CamposServicio } from "../campos-servicio";
import { editarServicio, guardarCobertura } from "../acciones";

export default async function EditarServicio({ params }: { params: Promise<{ id: string }> }) {
  const u = await requerirUsuario(["admin"]);
  const { id } = await params;
  const s = await db.servicio.findFirst({
    where: { id, consultorioId: u.consultorioId },
    include: { coberturas: { include: { obraSocial: true }, orderBy: [{ obraSocial: { nombre: "asc" } }, { vigenteDesde: "desc" }] } },
  });
  if (!s) notFound();
  const obrasSociales = await opcionesObrasSociales();
  return (
    <>
      <Titulo>{s.nombre}</Titulo>
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Datos del servicio">
          <FormAccion accion={editarServicio.bind(null, id)} textoBoton="Guardar">
            <CamposServicio v={s} conActivo />
          </FormAccion>
        </Tarjeta>
        <Tarjeta titulo="Cobertura por obra social">
          <p className="mb-3 text-sm text-slate-500">Precio con obra social = lo que cubre + el copago del paciente. Para actualizar un arancel cargá una nueva fecha de vigencia: el anterior queda en la historia.</p>
          <Tabla cabecera={["Obra social", "Cubre", "Copago", "Desde"]} vacio="Sin coberturas: se cobra precio particular.">
            {s.coberturas.map((c) => (
              <tr key={`${c.obraSocialId}-${c.vigenteDesde.toISOString()}`}>
                <td className="px-3 py-2">{c.obraSocial.nombre}</td>
                <td className="px-3 py-2">{pesos(c.montoCubierto)}</td>
                <td className="px-3 py-2">{pesos(c.copago)}</td>
                <td className="px-3 py-2">{fechaSola(c.vigenteDesde)}</td>
              </tr>
            ))}
          </Tabla>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <FormAccion accion={guardarCobertura.bind(null, id)} textoBoton="Guardar cobertura">
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo label="Obra social">
                  <Select name="obraSocialId" required defaultValue="">
                    <option value="" disabled>Elegí…</option>
                    {obrasSociales.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
                  </Select>
                </Campo>
                <Campo label="Vigente desde"><Input type="date" name="vigenteDesde" defaultValue={isoDia()} required /></Campo>
                <Campo label="Cubre la OS ($)"><Input type="number" name="montoCubierto" min={0} step="0.01" required /></Campo>
                <Campo label="Copago paciente ($)"><Input type="number" name="copago" min={0} step="0.01" defaultValue={0} required /></Campo>
              </div>
            </FormAccion>
          </div>
        </Tarjeta>
      </div>
    </>
  );
}
