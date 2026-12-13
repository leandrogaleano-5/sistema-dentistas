# Sistema de gestión para consultorios odontológicos

Turnos, pacientes, historia clínica, archivos y caja para un consultorio con varios dentistas.

**Estado:** fase 1 (uso diario). El roadmap completo está en el documento del modelo base.

## Qué hace la fase 1

| Módulo | Qué incluye |
| --- | --- |
| Agenda | Vista diaria por profesional, horarios de atención, bloqueos (vacaciones, feriados), turnos con box, estados (reservado, confirmado, en sala, atendido, ausente, cancelado), reprogramación. La base impide superponer turnos del mismo profesional o del mismo box. |
| Pacientes | Ficha con DNI, contacto (teléfono normalizado para WhatsApp), obra social, alergias destacadas, antecedentes y profesional de cabecera. Búsqueda por nombre, DNI o teléfono. |
| Historia clínica | Atenciones con motivo, diagnóstico, evolución, indicaciones, próximo control y prestaciones por pieza y cara (FDI). No se puede editar ni borrar (Ley 26.529): lo impide un trigger en la base. |
| Archivos | Radiografías, fotos, estudios y consentimientos por paciente, con descarga autenticada y auditada. |
| Servicios | Catálogo con duración y precio particular, y cobertura por obra social con historial de aranceles. |
| Caja | Apertura con efectivo inicial, cobros a pacientes (impactan en su cuenta corriente), gastos por categoría, totales por medio de pago y cierre con arqueo. |
| Usuarios | Roles admin, profesional y recepción. Recepción no ve historia clínica ni archivos clínicos. Todo cambio sensible queda en la tabla `auditoria`. |

## Tecnología

Next.js 16 (App Router, Server Actions) · TypeScript · Prisma 7 · PostgreSQL 15+ · Tailwind CSS 4.

## Cómo levantarlo en local

```bash
cp .env.example .env          # completá DATABASE_URL y SESSION_SECRET
npm install
npm run db:deploy             # crea las tablas
npm run db:seed               # datos de ejemplo
npm run dev                   # http://localhost:3000
```

Usuarios de ejemplo (contraseña `SEED_PASSWORD`, por defecto `cambiar123`):

- `admin@consultorio.local` · administración
- `recepcion@consultorio.local` · recepción
- `dra.perez@consultorio.local` y `dr.gomez@consultorio.local` · profesionales

Cambiá las contraseñas antes de usarlo con datos reales.

## Estructura

```
prisma/schema.prisma            modelo de datos
prisma/migrations/              SQL, incluye restricciones que Prisma no expresa
src/app/(app)/                  pantallas con sesión
src/app/api/archivos/[id]       descarga protegida de archivos
src/lib/                        base, sesión, formatos AR, caja, almacenamiento
src/proxy.ts                    redirección al login
```

## Antes de producción

- Datos de salud: alojar en un proveedor con backups diarios cifrados y fuera del servidor.
- Reemplazar `src/lib/almacenamiento.ts` por un bucket privado (S3, R2).
- `SESSION_SECRET` largo y al azar; HTTPS obligatorio.
