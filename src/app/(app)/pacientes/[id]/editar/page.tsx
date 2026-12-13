import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { opcionesObrasSociales, opcionesProfesionales } from "@/lib/consultas";
import { FormAccion } from "@/components/form-accion";
import { Tarjeta, Titulo } from "@/components/ui";
import { CamposPaciente } from "../../form-paciente";
import { editarPaciente } from "../../acciones";

export default async function EditarPaciente({ params }: { params: Promise<{ id: string }> }) {
  const u = await requerirUsuario();
  const { id } = await params;
  const paciente = await db.paciente.findFirst({ where: { id, consultorioId: u.consultorioId } });
  if (!paciente) notFound();
  const [obrasSociales, profesionales] = await Promise.all([opcionesObrasSociales(), opcionesProfesionales(u.consultorioId)]);
  return (
    <>
      <Titulo>Editar paciente</Titulo>
      <Tarjeta>
        <FormAccion accion={editarPaciente.bind(null, id)} textoBoton="Guardar cambios">
          <CamposPaciente v={paciente} obrasSociales={obrasSociales} profesionales={profesionales} />
        </FormAccion>
      </Tarjeta>
    </>
  );
}
