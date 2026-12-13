import { requerirUsuario } from "@/lib/auth";
import { cerrarSesion } from "@/app/login/acciones";
import { Navegacion } from "./navegacion";

const ETIQUETA_ROL = { admin: "Administración", profesional: "Profesional", recepcion: "Recepción" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await requerirUsuario();
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-lg font-semibold text-teal-700">Consultorio</p>
          <p className="text-xs text-slate-500">Gestión odontológica</p>
        </div>
        <Navegacion rol={usuario.rol} />
        <div className="mt-auto border-t border-slate-200 px-5 py-4 text-sm">
          <p className="font-medium">{usuario.nombre}</p>
          <p className="mb-2 text-xs text-slate-500">{ETIQUETA_ROL[usuario.rol]}</p>
          <form action={cerrarSesion}>
            <button className="text-xs font-medium text-slate-500 hover:text-rose-600">Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
