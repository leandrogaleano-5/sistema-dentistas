"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Rol = "admin" | "profesional" | "recepcion";
const ITEMS: { href: string; texto: string; roles: Rol[] }[] = [
  { href: "/", texto: "Inicio", roles: ["admin", "profesional", "recepcion"] },
  { href: "/agenda", texto: "Agenda", roles: ["admin", "profesional", "recepcion"] },
  { href: "/pacientes", texto: "Pacientes", roles: ["admin", "profesional", "recepcion"] },
  { href: "/caja", texto: "Caja", roles: ["admin", "recepcion"] },
  { href: "/servicios", texto: "Servicios", roles: ["admin", "profesional", "recepcion"] },
  { href: "/obras-sociales", texto: "Obras sociales", roles: ["admin", "recepcion"] },
  { href: "/configuracion", texto: "Configuración", roles: ["admin"] },
];

export function Navegacion({ rol }: { rol: Rol }) {
  const ruta = usePathname();
  return (
    <nav className="flex flex-col gap-1 p-3">
      {ITEMS.filter((i) => i.roles.includes(rol)).map((i) => {
        const activo = i.href === "/" ? ruta === "/" : ruta.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${activo ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-50"}`}
          >
            {i.texto}
          </Link>
        );
      })}
    </nav>
  );
}
