import { FormAccion } from "@/components/form-accion";
import { Campo, Input } from "@/components/ui";
import { iniciarSesion } from "./acciones";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Consultorio</h1>
        <p className="mb-6 text-sm text-slate-500">Ingresá con tu usuario</p>
        <FormAccion accion={iniciarSesion} textoBoton="Ingresar">
          <Campo label="Email">
            <Input name="email" type="email" required autoComplete="username" />
          </Campo>
          <Campo label="Contraseña">
            <Input name="password" type="password" required autoComplete="current-password" />
          </Campo>
        </FormAccion>
      </div>
    </main>
  );
}
