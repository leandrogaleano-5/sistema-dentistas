import { Campo, Input, Select, Textarea } from "@/components/ui";

type Opcion = { id: string; nombre: string };
type Valores = Partial<{
  nombre: string; apellido: string; dni: string | null; fechaNacimiento: Date | null; sexo: string | null;
  telefono: string | null; email: string | null; direccion: string | null; obraSocialId: string | null;
  nroAfiliado: string | null; planCobertura: string | null; alergias: string | null; antecedentes: string | null;
  profesionalCabeceraId: string | null; comoNosConocio: string | null; aceptaRecordatorios: boolean;
}>;

export function CamposPaciente({ v = {}, obrasSociales, profesionales }: { v?: Valores; obrasSociales: Opcion[]; profesionales: Opcion[] }) {
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Datos personales</legend>
        <Campo label="Nombre *"><Input name="nombre" required defaultValue={v.nombre} /></Campo>
        <Campo label="Apellido *"><Input name="apellido" required defaultValue={v.apellido} /></Campo>
        <Campo label="DNI"><Input name="dni" inputMode="numeric" defaultValue={v.dni ?? ""} /></Campo>
        <Campo label="Fecha de nacimiento"><Input name="fechaNacimiento" type="date" defaultValue={v.fechaNacimiento?.toISOString().slice(0, 10)} /></Campo>
        <Campo label="Sexo">
          <Select name="sexo" defaultValue={v.sexo ?? ""}>
            <option value="">—</option><option>Femenino</option><option>Masculino</option><option>Otro</option>
          </Select>
        </Campo>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Contacto</legend>
        <Campo label="Teléfono (celular)" ayuda="Se guarda listo para WhatsApp"><Input name="telefono" type="tel" defaultValue={v.telefono ?? ""} /></Campo>
        <Campo label="Email"><Input name="email" type="email" defaultValue={v.email ?? ""} /></Campo>
        <Campo label="Dirección"><Input name="direccion" defaultValue={v.direccion ?? ""} /></Campo>
        <label className="flex items-center gap-2 text-sm sm:col-span-3">
          <input type="checkbox" name="aceptaRecordatorios" defaultChecked={v.aceptaRecordatorios ?? true} />
          Acepta recibir recordatorios de turnos
        </label>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Cobertura</legend>
        <Campo label="Obra social / prepaga">
          <Select name="obraSocialId" defaultValue={v.obraSocialId ?? ""}>
            <option value="">Particular</option>
            {obrasSociales.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </Select>
        </Campo>
        <Campo label="Nº de afiliado"><Input name="nroAfiliado" defaultValue={v.nroAfiliado ?? ""} /></Campo>
        <Campo label="Plan"><Input name="planCobertura" defaultValue={v.planCobertura ?? ""} /></Campo>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Salud y seguimiento</legend>
        <Campo label="Alergias" ayuda="Se muestra en rojo en la ficha"><Textarea name="alergias" defaultValue={v.alergias ?? ""} /></Campo>
        <Campo label="Antecedentes y medicación"><Textarea name="antecedentes" defaultValue={v.antecedentes ?? ""} /></Campo>
        <Campo label="Profesional de cabecera">
          <Select name="profesionalCabeceraId" defaultValue={v.profesionalCabeceraId ?? ""}>
            <option value="">—</option>
            {profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </Select>
        </Campo>
        <Campo label="¿Cómo nos conoció?">
          <Select name="comoNosConocio" defaultValue={v.comoNosConocio ?? ""}>
            <option value="">—</option>
            {["Recomendación", "Instagram", "Google", "Obra social", "Pasó por la puerta", "Otro"].map((o) => <option key={o}>{o}</option>)}
          </Select>
        </Campo>
      </fieldset>
    </div>
  );
}
