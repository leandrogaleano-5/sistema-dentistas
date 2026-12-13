import { requerirUsuario } from "@/lib/auth";
import { opcionesObrasSociales, opcionesProfesionales } from "@/lib/consultas";
import { FormAccion } from "@/components/form-accion";
import { Tarjeta, Titulo } from "@/components/ui";
import { CamposPaciente } from "../form-paciente";
import { crearPaciente } from "../acciones";

export default async function NuevoPaciente() {
  const u = await requerirUsuario();
  const [obrasSociales, profesionales] = await Promise.all([opcionesObrasSociales(), opcionesProfesionales(u.consultorioId)]);
  return (
    <>
      <Titulo>Nuevo paciente</Titulo>
      <Tarjeta>
        <FormAccion accion={crearPaciente} textoBoton="Guardar paciente">
          <CamposPaciente obrasSociales={obrasSociales} profesionales={profesionales} />
        </FormAccion>
      </Tarjeta>
    </>
  );
}
