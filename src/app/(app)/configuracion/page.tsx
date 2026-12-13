import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { FormAccion } from "@/components/form-accion";
import { Campo, Etiqueta, Input, Select, Tabla, Tarjeta, Titulo } from "@/components/ui";
import { fechaHora } from "@/lib/formato";
import { alternarUsuario, borrarBloqueo, borrarHorario, crearBloqueo, crearBox, crearHorario, crearUsuario } from "./acciones";

const DIAS = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const ROL = { admin: "Administración", profesional: "Profesional", recepcion: "Recepción" };

export default async function ConfiguracionPage() {
  const u = await requerirUsuario(["admin"]);
  const [usuarios, profesionales, boxes, horarios, bloqueos] = await Promise.all([
    db.usuario.findMany({ where: { consultorioId: u.consultorioId }, orderBy: [{ activo: "desc" }, { nombre: "asc" }], include: { profesional: true } }),
    db.profesional.findMany({ where: { consultorioId: u.consultorioId, activo: true }, orderBy: { apellido: "asc" } }),
    db.box.findMany({ where: { consultorioId: u.consultorioId }, orderBy: { nombre: "asc" } }),
    db.horarioProfesional.findMany({ where: { profesional: { consultorioId: u.consultorioId } }, include: { profesional: true, box: true }, orderBy: [{ profesional: { apellido: "asc" } }, { diaSemana: "asc" }, { horaDesde: "asc" }] }),
    db.bloqueoAgenda.findMany({ where: { hasta: { gte: new Date() } }, include: { profesional: true }, orderBy: { desde: "asc" } }),
  ]);

  return (
    <>
      <Titulo>Configuración</Titulo>
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
          <Tarjeta titulo="Usuarios">
            <Tabla cabecera={["Nombre", "Email", "Rol", "Matrícula", ""]}>
              {usuarios.map((x) => (
                <tr key={x.id} className={x.activo ? "" : "text-slate-400"}>
                  <td className="px-3 py-2 font-medium">
                    {x.profesional && <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: x.profesional.colorAgenda }} />}
                    {x.nombre}
                  </td>
                  <td className="px-3 py-2">{x.email}</td>
                  <td className="px-3 py-2">{ROL[x.rol]}</td>
                  <td className="px-3 py-2">{x.profesional?.matricula}</td>
                  <td className="px-3 py-2 text-right">
                    {x.id !== u.usuarioId && (
                      <form action={alternarUsuario.bind(null, x.id)}><button className="text-xs text-slate-600 hover:underline">{x.activo ? "Desactivar" : "Reactivar"}</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </Tabla>
          </Tarjeta>
          <Tarjeta titulo="Nuevo usuario">
            <FormAccion accion={crearUsuario} textoBoton="Crear usuario">
              <Campo label="Rol">
                <Select name="rol" defaultValue="profesional">
                  {Object.entries(ROL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Campo>
              <Campo label="Nombre"><Input name="nombre" required /></Campo>
              <Campo label="Email"><Input name="email" type="email" required /></Campo>
              <Campo label="Contraseña inicial" ayuda="Mínimo 8 caracteres"><Input name="password" type="password" minLength={8} required /></Campo>
              <p className="text-xs font-medium text-slate-500">Solo para profesionales</p>
              <Campo label="Apellido"><Input name="apellido" /></Campo>
              <Campo label="Matrícula"><Input name="matricula" /></Campo>
              <Campo label="Especialidad"><Input name="especialidad" placeholder="General, Ortodoncia…" /></Campo>
              <Campo label="Color en la agenda"><Input name="colorAgenda" type="color" defaultValue="#0d9488" className="h-10 w-20 p-1" /></Campo>
            </FormAccion>
          </Tarjeta>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
          <Tarjeta titulo="Horarios de atención">
            <Tabla cabecera={["Profesional", "Día", "Horario", "Box", ""]} vacio="Sin horarios: la agenda aparece gris.">
              {horarios.map((h) => (
                <tr key={h.id}>
                  <td className="px-3 py-2">{h.profesional.nombre} {h.profesional.apellido}</td>
                  <td className="px-3 py-2">{DIAS[h.diaSemana]}</td>
                  <td className="px-3 py-2">{h.horaDesde} a {h.horaHasta}</td>
                  <td className="px-3 py-2">{h.box?.nombre}</td>
                  <td className="px-3 py-2 text-right"><form action={borrarHorario.bind(null, h.id)}><button className="text-xs text-rose-600 hover:underline">Quitar</button></form></td>
                </tr>
              ))}
            </Tabla>
          </Tarjeta>
          <Tarjeta titulo="Agregar horario">
            <FormAccion accion={crearHorario} textoBoton="Agregar">
              <Campo label="Profesional">
                <Select name="profesionalId" required defaultValue="">
                  <option value="" disabled>Elegí…</option>
                  {profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}
                </Select>
              </Campo>
              <div className="flex flex-wrap gap-3 text-sm">
                {DIAS.slice(1).map((d, i) => <label key={d} className="flex items-center gap-1"><input type="checkbox" name="dias" value={i + 1} defaultChecked={i < 5} /> {d}</label>)}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Desde"><Input type="time" name="horaDesde" defaultValue="09:00" required /></Campo>
                <Campo label="Hasta"><Input type="time" name="horaHasta" defaultValue="13:00" required /></Campo>
              </div>
              <Campo label="Box">
                <Select name="boxId" defaultValue="">
                  <option value="">Sin box fijo</option>
                  {boxes.filter((b) => b.activo).map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                </Select>
              </Campo>
            </FormAccion>
          </Tarjeta>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
          <Tarjeta titulo="Bloqueos de agenda (vacaciones, feriados)">
            <Tabla cabecera={["Quién", "Desde", "Hasta", "Motivo", ""]} vacio="No hay bloqueos próximos.">
              {bloqueos.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2">{b.profesional ? `${b.profesional.nombre} ${b.profesional.apellido}` : "Todo el consultorio"}</td>
                  <td className="px-3 py-2">{fechaHora(b.desde)}</td>
                  <td className="px-3 py-2">{fechaHora(b.hasta)}</td>
                  <td className="px-3 py-2">{b.motivo}</td>
                  <td className="px-3 py-2 text-right"><form action={borrarBloqueo.bind(null, b.id)}><button className="text-xs text-rose-600 hover:underline">Quitar</button></form></td>
                </tr>
              ))}
            </Tabla>
          </Tarjeta>
          <Tarjeta titulo="Agregar bloqueo">
            <FormAccion accion={crearBloqueo} textoBoton="Bloquear">
              <Campo label="Quién">
                <Select name="profesionalId" defaultValue="">
                  <option value="">Todo el consultorio</option>
                  {profesionales.map((p) => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}
                </Select>
              </Campo>
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Desde (día)"><Input type="date" name="desdeDia" required /></Campo>
                <Campo label="Hora"><Input type="time" name="desdeHora" /></Campo>
                <Campo label="Hasta (día)"><Input type="date" name="hastaDia" required /></Campo>
                <Campo label="Hora"><Input type="time" name="hastaHora" /></Campo>
              </div>
              <Campo label="Motivo"><Input name="motivo" placeholder="Vacaciones, feriado, congreso…" /></Campo>
            </FormAccion>
          </Tarjeta>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
          <Tarjeta titulo="Boxes / sillones">
            <Tabla cabecera={["Nombre", "Descripción", ""]} vacio="Sin boxes cargados.">
              {boxes.map((b) => (
                <tr key={b.id}><td className="px-3 py-2 font-medium">{b.nombre}</td><td className="px-3 py-2">{b.descripcion}</td><td className="px-3 py-2">{!b.activo && <Etiqueta>Inactivo</Etiqueta>}</td></tr>
              ))}
            </Tabla>
          </Tarjeta>
          <Tarjeta titulo="Agregar box">
            <FormAccion accion={crearBox} textoBoton="Agregar">
              <Campo label="Nombre"><Input name="nombre" required placeholder="Box 1" /></Campo>
              <Campo label="Descripción"><Input name="descripcion" placeholder="Sillón con rayos" /></Campo>
            </FormAccion>
          </Tarjeta>
        </div>
      </div>
    </>
  );
}
