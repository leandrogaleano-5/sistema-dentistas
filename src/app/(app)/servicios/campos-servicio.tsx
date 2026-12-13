import { Campo, Input } from "@/components/ui";

type V = Partial<{ nombre: string; codigo: string | null; categoria: string | null; duracionMin: number; precioParticular: unknown; requierePieza: boolean; activo: boolean }>;

export function CamposServicio({ v = {}, conActivo = false }: { v?: V; conActivo?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo label="Nombre *" className="sm:col-span-2"><Input name="nombre" required defaultValue={v.nombre} /></Campo>
      <Campo label="Categoría" ayuda="Prevención, Operatoria, Endodoncia…"><Input name="categoria" defaultValue={v.categoria ?? ""} list="categorias" /></Campo>
      <Campo label="Código de nomenclador"><Input name="codigo" defaultValue={v.codigo ?? ""} /></Campo>
      <Campo label="Duración (min) *"><Input name="duracionMin" type="number" min={5} step={5} required defaultValue={v.duracionMin ?? 30} /></Campo>
      <Campo label="Precio particular ($) *"><Input name="precioParticular" type="number" min={0} step="0.01" required defaultValue={v.precioParticular ? String(v.precioParticular) : ""} /></Campo>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requierePieza" defaultChecked={v.requierePieza} /> Se registra sobre una pieza dental</label>
      {conActivo && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="activo" defaultChecked={v.activo ?? true} /> Activo</label>}
      <datalist id="categorias">
        {["Diagnóstico", "Prevención", "Operatoria", "Endodoncia", "Periodoncia", "Cirugía", "Prótesis", "Ortodoncia", "Estética", "Implantes", "Odontopediatría"].map((c) => <option key={c} value={c} />)}
      </datalist>
    </div>
  );
}
