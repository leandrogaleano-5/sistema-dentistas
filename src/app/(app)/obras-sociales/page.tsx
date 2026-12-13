import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/audit";
import { errorAmigable, validar } from "@/lib/acciones";
import { FormAccion, type EstadoAccion } from "@/components/form-accion";
import { Campo, Etiqueta, Input, Select, Tabla, Tarjeta, Titulo } from "@/components/ui";

const ETIQUETA_TIPO = { obra_social: "Obra social", prepaga: "Prepaga", particular: "Particular" };

async function crearObraSocial(_: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  "use server";
  const u = await requerirUsuario(["admin", "recepcion"]);
  const v = validar(z.object({ nombre: z.string({ message: "es obligatorio" }).min(1), tipo: z.enum(["obra_social", "prepaga", "particular"]), requiereAutorizacion: z.string().optional() }), formData);
  if ("error" in v) return v;
  try {
    const o = await db.obraSocial.create({ data: { nombre: v.datos.nombre, tipo: v.datos.tipo, requiereAutorizacion: v.datos.requiereAutorizacion === "on" } });
    await auditar(u.usuarioId, "obra_social", o.id, "crear");
  } catch (e) {
    return errorAmigable(e);
  }
  revalidatePath("/obras-sociales");
  return { ok: "Obra social agregada." };
}

export default async function ObrasSocialesPage() {
  await requerirUsuario(["admin", "recepcion"]);
  const obras = await db.obraSocial.findMany({ orderBy: { nombre: "asc" }, include: { _count: { select: { pacientes: true } } } });
  return (
    <>
      <Titulo>Obras sociales y prepagas</Titulo>
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <Tarjeta>
          <Tabla cabecera={["Nombre", "Tipo", "Autorización", "Pacientes"]}>
            {obras.map((o) => (
              <tr key={o.id}>
                <td className="px-3 py-2 font-medium">{o.nombre}</td>
                <td className="px-3 py-2">{ETIQUETA_TIPO[o.tipo]}</td>
                <td className="px-3 py-2">{o.requiereAutorizacion && <Etiqueta color="ambar">Requiere</Etiqueta>}</td>
                <td className="px-3 py-2">{o._count.pacientes}</td>
              </tr>
            ))}
          </Tabla>
        </Tarjeta>
        <Tarjeta titulo="Agregar">
          <FormAccion accion={crearObraSocial} textoBoton="Agregar">
            <Campo label="Nombre"><Input name="nombre" required /></Campo>
            <Campo label="Tipo">
              <Select name="tipo" defaultValue="obra_social">
                {Object.entries(ETIQUETA_TIPO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Campo>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requiereAutorizacion" /> Pide autorización previa</label>
          </FormAccion>
        </Tarjeta>
      </div>
    </>
  );
}
