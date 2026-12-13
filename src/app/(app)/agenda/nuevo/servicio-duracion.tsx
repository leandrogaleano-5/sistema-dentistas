"use client";
import { useState } from "react";
import { Campo, Input, Select } from "@/components/ui";

/** Al elegir el servicio, propone su duración estándar. */
export function CamposServicioDuracion({ servicios, servicioInicial, duracionInicial }: {
  servicios: { id: string; nombre: string; duracionMin: number }[];
  servicioInicial?: string;
  duracionInicial?: number;
}) {
  const [duracion, setDuracion] = useState(duracionInicial ?? 30);
  return (
    <>
      <Campo label="Servicio">
        <Select name="servicioId" defaultValue={servicioInicial ?? ""} onChange={(e) => {
          const s = servicios.find((x) => x.id === e.target.value);
          if (s) setDuracion(s.duracionMin);
        }}>
          <option value="">Sin especificar</option>
          {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre} ({s.duracionMin} min)</option>)}
        </Select>
      </Campo>
      <Campo label="Duración (min) *">
        <Input type="number" name="duracionMin" min={5} max={480} step={5} required value={duracion} onChange={(e) => setDuracion(Number(e.target.value))} />
      </Campo>
    </>
  );
}
