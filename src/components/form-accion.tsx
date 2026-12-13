"use client";
import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { Aviso, Boton } from "./ui";

export type EstadoAccion = { error?: string; ok?: string } | undefined;
type Accion = (estado: EstadoAccion, formData: FormData) => Promise<EstadoAccion>;

/** Formulario que muestra el error u OK que devuelve la Server Action. */
export function FormAccion({ accion, children, className = "", textoBoton, botonVariante }: {
  accion: Accion;
  children: ReactNode;
  className?: string;
  textoBoton?: string;
  botonVariante?: "primario" | "secundario" | "peligro";
}) {
  const [estado, despachar, pendiente] = useActionState(accion, undefined);
  // Enviamos a mano para que, si hay un error, el formulario no se vacíe (React lo resetea con action={}).
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => despachar(datos));
  }
  return (
    <form onSubmit={enviar} className={`flex flex-col gap-4 ${className}`} aria-busy={pendiente}>
      {estado?.error && <Aviso>{estado.error}</Aviso>}
      {estado?.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      {children}
      {textoBoton && (
        <div>
          <Boton type="submit" disabled={pendiente} variante={botonVariante}>{pendiente ? "Guardando…" : textoBoton}</Boton>
        </div>
      )}
    </form>
  );
}
