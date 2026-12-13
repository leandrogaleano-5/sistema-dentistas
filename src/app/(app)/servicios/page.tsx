import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { FormAccion } from "@/components/form-accion";
import { Etiqueta, Tabla, Tarjeta, Titulo } from "@/components/ui";
import { pesos } from "@/lib/formato";
import { CamposServicio } from "./campos-servicio";
import { crearServicio } from "./acciones";

export default async function ServiciosPage() {
  const u = await requerirUsuario();
  const servicios = await db.servicio.findMany({
    where: { consultorioId: u.consultorioId },
    orderBy: [{ activo: "desc" }, { categoria: "asc" }, { nombre: "asc" }],
    include: { _count: { select: { coberturas: true } } },
  });
  const esAdmin = u.rol === "admin";
  return (
    <>
      <Titulo>Servicios</Titulo>
      <div className={`grid gap-4 ${esAdmin ? "lg:grid-cols-[1fr_22rem]" : ""}`}>
        <Tarjeta>
          <Tabla cabecera={["Servicio", "Categoría", "Duración", "Precio particular", "Coberturas"]}>
            {servicios.map((s) => (
              <tr key={s.id} className={s.activo ? "" : "text-slate-400"}>
                <td className="px-3 py-2">
                  {esAdmin ? <Link href={`/servicios/${s.id}`} className="font-medium text-teal-700 hover:underline">{s.nombre}</Link> : s.nombre}
                  {s.codigo && <span className="text-xs text-slate-500"> · {s.codigo}</span>}
                  {!s.activo && <> <Etiqueta>Inactivo</Etiqueta></>}
                </td>
                <td className="px-3 py-2">{s.categoria}</td>
                <td className="px-3 py-2">{s.duracionMin} min</td>
                <td className="px-3 py-2">{pesos(s.precioParticular)}</td>
                <td className="px-3 py-2">{s._count.coberturas || ""}</td>
              </tr>
            ))}
          </Tabla>
        </Tarjeta>
        {esAdmin && (
          <Tarjeta titulo="Nuevo servicio">
            <FormAccion accion={crearServicio} textoBoton="Crear servicio">
              <CamposServicio />
            </FormAccion>
          </Tarjeta>
        )}
      </div>
    </>
  );
}
