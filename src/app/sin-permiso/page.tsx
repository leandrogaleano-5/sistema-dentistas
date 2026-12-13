import Link from "next/link";

export default function SinPermiso() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="text-xl font-semibold">No tenés permiso para ver esta sección</h1>
      <p className="text-sm text-slate-500">Si creés que es un error, pedile al administrador que revise tu rol.</p>
      <Link href="/" className="text-sm font-medium text-teal-700 hover:underline">Volver al inicio</Link>
    </main>
  );
}
