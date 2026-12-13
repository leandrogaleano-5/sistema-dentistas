import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { BotonLink, Input, Tabla, Tarjeta, Titulo } from "@/components/ui";
import { edad, fechaHora } from "@/lib/formato";
import type { Prisma } from "@/generated/prisma/client";

export default async function PacientesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const u = await requerirUsuario();
  const { q = "" } = await searchParams;
  const texto = q.trim();
  const where: Prisma.PacienteWhereInput = { consultorioId: u.consultorioId, activo: true };
  if (texto) {
    const palabras = texto.split(/\s+/);
    where.AND = palabras.map((p) => ({
      OR: [
        { nombre: { contains: p, mode: "insensitive" } },
        { apellido: { contains: p, mode: "insensitive" } },
        { dni: { contains: p } },
        { telefono: { contains: p } },
      ],
    }));
  }
  const pacientes = await db.paciente.findMany({
    where,
    orderBy: [{ apellido: "asc" }, { nombre: "asc" }],
    take: 100,
    include: {
      obraSocial: true,
      turnos: { where: { inicio: { gte: new Date() }, estado: { in: ["reservado", "confirmado"] } }, orderBy: { inicio: "asc" }, take: 1 },
    },
  });

  return (
    <>
      <Titulo accion={<BotonLink href="/pacientes/nuevo">Nuevo paciente</BotonLink>}>Pacientes</Titulo>
      <Tarjeta>
        <form className="mb-4">
          <Input name="q" defaultValue={q} placeholder="Buscar por nombre, apellido, DNI o teléfono" className="w-full max-w-md" autoFocus />
        </form>
        <Tabla cabecera={["Paciente", "DNI", "Edad", "Cobertura", "Teléfono", "Próximo turno"]} vacio={texto ? "No se encontraron pacientes." : "Todavía no hay pacientes cargados."}>
          {pacientes.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="px-3 py-2">
                <Link href={`/pacientes/${p.id}`} className="font-medium text-teal-700 hover:underline">{p.apellido}, {p.nombre}</Link>
              </td>
              <td className="px-3 py-2">{p.dni}</td>
              <td className="px-3 py-2">{edad(p.fechaNacimiento) ?? ""}</td>
              <td className="px-3 py-2">{p.obraSocial?.nombre ?? "Particular"}</td>
              <td className="px-3 py-2">{p.telefono}</td>
              <td className="px-3 py-2">{p.turnos[0] ? fechaHora(p.turnos[0].inicio) : ""}</td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
    </>
  );
}
