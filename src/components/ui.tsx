import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-slate-900">{children}</h1>
      {accion}
    </div>
  );
}

export function Tarjeta({ children, titulo, className = "" }: { children: ReactNode; titulo?: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {titulo && <h2 className="mb-4 text-base font-semibold text-slate-800">{titulo}</h2>}
      {children}
    </section>
  );
}

const estilosBoton = {
  primario: "bg-teal-600 text-white hover:bg-teal-700",
  secundario: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  peligro: "bg-rose-600 text-white hover:bg-rose-700",
};

export function Boton({ variante = "primario", className = "", ...props }: ComponentProps<"button"> & { variante?: keyof typeof estilosBoton }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${estilosBoton[variante]} ${className}`}
    />
  );
}

export function BotonLink({ variante = "primario", className = "", ...props }: ComponentProps<typeof Link> & { variante?: keyof typeof estilosBoton }) {
  return (
    <Link
      {...props}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition ${estilosBoton[variante]} ${className}`}
    />
  );
}

export function Campo({ label, children, ayuda, className = "" }: { label: string; children: ReactNode; ayuda?: string; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span className="font-medium text-slate-700">{label}</span>
      {children}
      {ayuda && <span className="text-xs text-slate-500">{ayuda}</span>}
    </label>
  );
}

const claseInput =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500";

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${claseInput} ${props.className ?? ""}`} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={`${claseInput} ${props.className ?? ""}`} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea rows={3} {...props} className={`${claseInput} ${props.className ?? ""}`} />;
}

export function Tabla({ cabecera, children, vacio }: { cabecera: string[]; children: ReactNode; vacio?: string }) {
  const sinFilas = Array.isArray(children) ? children.length === 0 : !children;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {cabecera.map((c) => (
              <th key={c} className="px-3 py-2 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
      {sinFilas && <p className="px-3 py-6 text-center text-sm text-slate-500">{vacio ?? "No hay datos todavía."}</p>}
    </div>
  );
}

const coloresEtiqueta: Record<string, string> = {
  gris: "bg-slate-100 text-slate-700",
  verde: "bg-emerald-100 text-emerald-800",
  azul: "bg-sky-100 text-sky-800",
  ambar: "bg-amber-100 text-amber-800",
  rojo: "bg-rose-100 text-rose-800",
  violeta: "bg-violet-100 text-violet-800",
};

export function Etiqueta({ children, color = "gris" }: { children: ReactNode; color?: keyof typeof coloresEtiqueta }) {
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${coloresEtiqueta[color]}`}>{children}</span>;
}

export const COLOR_ESTADO_TURNO: Record<string, keyof typeof coloresEtiqueta> = {
  reservado: "gris",
  confirmado: "azul",
  en_sala: "violeta",
  atendido: "verde",
  ausente: "rojo",
  cancelado: "ambar",
};

export function Aviso({ children, tipo = "error" }: { children: ReactNode; tipo?: "error" | "ok" | "info" }) {
  const c = { error: "border-rose-200 bg-rose-50 text-rose-800", ok: "border-emerald-200 bg-emerald-50 text-emerald-800", info: "border-sky-200 bg-sky-50 text-sky-800" }[tipo];
  return <div className={`rounded-lg border px-4 py-3 text-sm ${c}`}>{children}</div>;
}
