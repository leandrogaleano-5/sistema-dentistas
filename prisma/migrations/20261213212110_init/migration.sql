-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('admin', 'profesional', 'recepcion');

-- CreateEnum
CREATE TYPE "estado_turno" AS ENUM ('reservado', 'confirmado', 'en_sala', 'atendido', 'ausente', 'cancelado');

-- CreateEnum
CREATE TYPE "origen_turno" AS ENUM ('recepcion', 'turnero_web', 'telefono', 'whatsapp');

-- CreateEnum
CREATE TYPE "estado_solicitud" AS ENUM ('pendiente', 'agendada', 'descartada');

-- CreateEnum
CREATE TYPE "cara_dental" AS ENUM ('oclusal', 'mesial', 'distal', 'vestibular', 'lingual_palatina', 'completa');

-- CreateEnum
CREATE TYPE "estado_plan" AS ENUM ('borrador', 'presentado', 'aceptado', 'rechazado', 'en_curso', 'finalizado');

-- CreateEnum
CREATE TYPE "tipo_archivo" AS ENUM ('radiografia', 'foto', 'estudio', 'consentimiento', 'receta', 'otro');

-- CreateEnum
CREATE TYPE "medio_pago" AS ENUM ('efectivo', 'debito', 'credito', 'transferencia', 'mercado_pago', 'obra_social', 'otro');

-- CreateEnum
CREATE TYPE "tipo_movimiento" AS ENUM ('ingreso', 'egreso');

-- CreateEnum
CREATE TYPE "tipo_cobertura" AS ENUM ('obra_social', 'prepaga', 'particular');

-- CreateTable
CREATE TABLE "consultorio" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "cuit" VARCHAR(13),
    "direccion" TEXT,
    "telefono" TEXT,
    "email" TEXT,
    "zona_horaria" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consultorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "rol" "rol_usuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimo_acceso" TIMESTAMPTZ,
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profesional" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "usuario_id" UUID,
    "nombre" TEXT NOT NULL,
    "apellido" TEXT NOT NULL,
    "matricula" TEXT NOT NULL,
    "especialidad" TEXT,
    "color_agenda" VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "profesional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "box" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "box_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditoria" (
    "id" BIGSERIAL NOT NULL,
    "usuario_id" UUID,
    "tabla" TEXT NOT NULL,
    "registro_id" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "cambios" JSONB,
    "ocurrido_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "obra_social" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "tipo_cobertura" NOT NULL DEFAULT 'obra_social',
    "requiere_autorizacion" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "obra_social_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "dni" VARCHAR(12),
    "nombre" TEXT NOT NULL,
    "apellido" TEXT NOT NULL,
    "fecha_nacimiento" DATE,
    "sexo" TEXT,
    "telefono" TEXT,
    "email" TEXT,
    "direccion" TEXT,
    "obra_social_id" UUID,
    "nro_afiliado" TEXT,
    "plan_cobertura" TEXT,
    "alergias" TEXT,
    "antecedentes" TEXT,
    "profesional_cabecera_id" UUID,
    "como_nos_conocio" TEXT,
    "acepta_recordatorios" BOOLEAN NOT NULL DEFAULT true,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paciente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicio" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "codigo" VARCHAR(20),
    "nombre" TEXT NOT NULL,
    "categoria" TEXT,
    "duracion_min" INTEGER NOT NULL DEFAULT 30,
    "precio_particular" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "requiere_pieza" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "servicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicio_cobertura" (
    "servicio_id" UUID NOT NULL,
    "obra_social_id" UUID NOT NULL,
    "monto_cubierto" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "copago" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "vigente_desde" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "servicio_cobertura_pkey" PRIMARY KEY ("servicio_id","obra_social_id","vigente_desde")
);

-- CreateTable
CREATE TABLE "horario_profesional" (
    "id" UUID NOT NULL,
    "profesional_id" UUID NOT NULL,
    "box_id" UUID,
    "dia_semana" SMALLINT NOT NULL,
    "hora_desde" VARCHAR(5) NOT NULL,
    "hora_hasta" VARCHAR(5) NOT NULL,
    "acepta_turnero" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "horario_profesional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bloqueo_agenda" (
    "id" UUID NOT NULL,
    "profesional_id" UUID,
    "desde" TIMESTAMPTZ NOT NULL,
    "hasta" TIMESTAMPTZ NOT NULL,
    "motivo" TEXT,

    CONSTRAINT "bloqueo_agenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "turno" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "paciente_id" UUID NOT NULL,
    "profesional_id" UUID NOT NULL,
    "box_id" UUID,
    "servicio_id" UUID,
    "inicio" TIMESTAMPTZ NOT NULL,
    "fin" TIMESTAMPTZ NOT NULL,
    "estado" "estado_turno" NOT NULL DEFAULT 'reservado',
    "origen" "origen_turno" NOT NULL DEFAULT 'recepcion',
    "es_primera_vez" BOOLEAN NOT NULL DEFAULT false,
    "motivo" TEXT,
    "notas" TEXT,
    "recordatorio_enviado_en" TIMESTAMPTZ,
    "confirmado_en" TIMESTAMPTZ,
    "cancelado_motivo" TEXT,
    "creado_por" UUID,
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "turno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitud_turno" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellido" TEXT NOT NULL,
    "dni" VARCHAR(12),
    "telefono" TEXT NOT NULL,
    "email" TEXT,
    "obra_social_texto" TEXT,
    "motivo" TEXT,
    "es_urgencia" BOOLEAN NOT NULL DEFAULT false,
    "profesional_preferido_id" UUID,
    "inicio_solicitado" TIMESTAMPTZ,
    "estado" "estado_solicitud" NOT NULL DEFAULT 'pendiente',
    "paciente_id" UUID,
    "turno_id" UUID,
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "solicitud_turno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "atencion" (
    "id" UUID NOT NULL,
    "paciente_id" UUID NOT NULL,
    "profesional_id" UUID NOT NULL,
    "turno_id" UUID,
    "fecha" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo_consulta" TEXT,
    "diagnostico" TEXT,
    "evolucion" TEXT,
    "indicaciones" TEXT,
    "proximo_control" DATE,
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "atencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_tratamiento" (
    "id" UUID NOT NULL,
    "paciente_id" UUID NOT NULL,
    "profesional_id" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "estado" "estado_plan" NOT NULL DEFAULT 'borrador',
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "valido_hasta" DATE,
    "aceptado_en" TIMESTAMPTZ,
    "notas" TEXT,
    "creado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plan_tratamiento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_tratamiento_item" (
    "id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "servicio_id" UUID NOT NULL,
    "pieza" SMALLINT,
    "cara" "cara_dental",
    "precio" DECIMAL(12,2) NOT NULL,
    "orden" SMALLINT NOT NULL DEFAULT 1,
    "realizado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "plan_tratamiento_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prestacion_realizada" (
    "id" UUID NOT NULL,
    "atencion_id" UUID NOT NULL,
    "servicio_id" UUID NOT NULL,
    "plan_item_id" UUID,
    "pieza" SMALLINT,
    "cara" "cara_dental",
    "precio" DECIMAL(12,2) NOT NULL,
    "a_cargo_obra_social" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "a_cargo_paciente" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "nro_autorizacion" TEXT,
    "notas" TEXT,

    CONSTRAINT "prestacion_realizada_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archivo" (
    "id" UUID NOT NULL,
    "paciente_id" UUID NOT NULL,
    "atencion_id" UUID,
    "tipo" "tipo_archivo" NOT NULL DEFAULT 'otro',
    "nombre_original" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "tamano_bytes" INTEGER NOT NULL,
    "pieza" SMALLINT,
    "descripcion" TEXT,
    "subido_por" UUID,
    "subido_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "archivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "caja_sesion" (
    "id" UUID NOT NULL,
    "consultorio_id" UUID NOT NULL,
    "abierta_por" UUID NOT NULL,
    "abierta_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "saldo_inicial" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cerrada_por" UUID,
    "cerrada_en" TIMESTAMPTZ,
    "efectivo_contado" DECIMAL(12,2),
    "observaciones" TEXT,

    CONSTRAINT "caja_sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pago" (
    "id" UUID NOT NULL,
    "paciente_id" UUID NOT NULL,
    "fecha" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "monto" DECIMAL(12,2) NOT NULL,
    "medio" "medio_pago" NOT NULL,
    "referencia" TEXT,
    "comprobante_nro" TEXT,
    "anulado" BOOLEAN NOT NULL DEFAULT false,
    "registrado_por" UUID,

    CONSTRAINT "pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimiento_caja" (
    "id" UUID NOT NULL,
    "caja_sesion_id" UUID NOT NULL,
    "tipo" "tipo_movimiento" NOT NULL,
    "concepto" TEXT NOT NULL,
    "categoria" TEXT,
    "monto" DECIMAL(12,2) NOT NULL,
    "medio" "medio_pago" NOT NULL,
    "pago_id" UUID,
    "anulado" BOOLEAN NOT NULL DEFAULT false,
    "registrado_por" UUID,
    "registrado_en" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimiento_caja_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "profesional_usuario_id_key" ON "profesional"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "box_consultorio_id_nombre_key" ON "box"("consultorio_id", "nombre");

-- CreateIndex
CREATE INDEX "auditoria_tabla_registro_id_idx" ON "auditoria"("tabla", "registro_id");

-- CreateIndex
CREATE UNIQUE INDEX "obra_social_nombre_key" ON "obra_social"("nombre");

-- CreateIndex
CREATE INDEX "paciente_consultorio_id_apellido_nombre_idx" ON "paciente"("consultorio_id", "apellido", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "paciente_consultorio_id_dni_key" ON "paciente"("consultorio_id", "dni");

-- CreateIndex
CREATE INDEX "turno_profesional_id_inicio_idx" ON "turno"("profesional_id", "inicio");

-- CreateIndex
CREATE INDEX "turno_paciente_id_inicio_idx" ON "turno"("paciente_id", "inicio" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "solicitud_turno_turno_id_key" ON "solicitud_turno"("turno_id");

-- CreateIndex
CREATE UNIQUE INDEX "atencion_turno_id_key" ON "atencion"("turno_id");

-- CreateIndex
CREATE INDEX "atencion_paciente_id_fecha_idx" ON "atencion"("paciente_id", "fecha" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "archivo_storage_key_key" ON "archivo"("storage_key");

-- CreateIndex
CREATE INDEX "archivo_paciente_id_subido_en_idx" ON "archivo"("paciente_id", "subido_en" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "movimiento_caja_pago_id_key" ON "movimiento_caja"("pago_id");

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profesional" ADD CONSTRAINT "profesional_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profesional" ADD CONSTRAINT "profesional_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "box" ADD CONSTRAINT "box_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente" ADD CONSTRAINT "paciente_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente" ADD CONSTRAINT "paciente_obra_social_id_fkey" FOREIGN KEY ("obra_social_id") REFERENCES "obra_social"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente" ADD CONSTRAINT "paciente_profesional_cabecera_id_fkey" FOREIGN KEY ("profesional_cabecera_id") REFERENCES "profesional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio" ADD CONSTRAINT "servicio_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio_cobertura" ADD CONSTRAINT "servicio_cobertura_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicio_cobertura" ADD CONSTRAINT "servicio_cobertura_obra_social_id_fkey" FOREIGN KEY ("obra_social_id") REFERENCES "obra_social"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "horario_profesional" ADD CONSTRAINT "horario_profesional_profesional_id_fkey" FOREIGN KEY ("profesional_id") REFERENCES "profesional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "horario_profesional" ADD CONSTRAINT "horario_profesional_box_id_fkey" FOREIGN KEY ("box_id") REFERENCES "box"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bloqueo_agenda" ADD CONSTRAINT "bloqueo_agenda_profesional_id_fkey" FOREIGN KEY ("profesional_id") REFERENCES "profesional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turno" ADD CONSTRAINT "turno_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turno" ADD CONSTRAINT "turno_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turno" ADD CONSTRAINT "turno_profesional_id_fkey" FOREIGN KEY ("profesional_id") REFERENCES "profesional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turno" ADD CONSTRAINT "turno_box_id_fkey" FOREIGN KEY ("box_id") REFERENCES "box"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turno" ADD CONSTRAINT "turno_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turno" ADD CONSTRAINT "turno_creado_por_fkey" FOREIGN KEY ("creado_por") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_turno" ADD CONSTRAINT "solicitud_turno_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_turno" ADD CONSTRAINT "solicitud_turno_profesional_preferido_id_fkey" FOREIGN KEY ("profesional_preferido_id") REFERENCES "profesional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_turno" ADD CONSTRAINT "solicitud_turno_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_turno" ADD CONSTRAINT "solicitud_turno_turno_id_fkey" FOREIGN KEY ("turno_id") REFERENCES "turno"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atencion" ADD CONSTRAINT "atencion_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atencion" ADD CONSTRAINT "atencion_profesional_id_fkey" FOREIGN KEY ("profesional_id") REFERENCES "profesional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atencion" ADD CONSTRAINT "atencion_turno_id_fkey" FOREIGN KEY ("turno_id") REFERENCES "turno"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_tratamiento" ADD CONSTRAINT "plan_tratamiento_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_tratamiento" ADD CONSTRAINT "plan_tratamiento_profesional_id_fkey" FOREIGN KEY ("profesional_id") REFERENCES "profesional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_tratamiento_item" ADD CONSTRAINT "plan_tratamiento_item_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plan_tratamiento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_tratamiento_item" ADD CONSTRAINT "plan_tratamiento_item_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestacion_realizada" ADD CONSTRAINT "prestacion_realizada_atencion_id_fkey" FOREIGN KEY ("atencion_id") REFERENCES "atencion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestacion_realizada" ADD CONSTRAINT "prestacion_realizada_servicio_id_fkey" FOREIGN KEY ("servicio_id") REFERENCES "servicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestacion_realizada" ADD CONSTRAINT "prestacion_realizada_plan_item_id_fkey" FOREIGN KEY ("plan_item_id") REFERENCES "plan_tratamiento_item"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_atencion_id_fkey" FOREIGN KEY ("atencion_id") REFERENCES "atencion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_subido_por_fkey" FOREIGN KEY ("subido_por") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caja_sesion" ADD CONSTRAINT "caja_sesion_consultorio_id_fkey" FOREIGN KEY ("consultorio_id") REFERENCES "consultorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caja_sesion" ADD CONSTRAINT "caja_sesion_abierta_por_fkey" FOREIGN KEY ("abierta_por") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caja_sesion" ADD CONSTRAINT "caja_sesion_cerrada_por_fkey" FOREIGN KEY ("cerrada_por") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pago" ADD CONSTRAINT "pago_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pago" ADD CONSTRAINT "pago_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimiento_caja" ADD CONSTRAINT "movimiento_caja_caja_sesion_id_fkey" FOREIGN KEY ("caja_sesion_id") REFERENCES "caja_sesion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimiento_caja" ADD CONSTRAINT "movimiento_caja_pago_id_fkey" FOREIGN KEY ("pago_id") REFERENCES "pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimiento_caja" ADD CONSTRAINT "movimiento_caja_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- =====================================================================
-- Reglas que Prisma no expresa: superposición de turnos, checks, vistas
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Un profesional no puede tener dos turnos activos superpuestos
ALTER TABLE "turno" ADD CONSTRAINT "turno_profesional_sin_superposicion"
    EXCLUDE USING gist ("profesional_id" WITH =, tstzrange("inicio", "fin") WITH &&)
    WHERE ("estado" NOT IN ('cancelado', 'ausente'));

-- Un box no puede estar ocupado por dos turnos activos a la vez
ALTER TABLE "turno" ADD CONSTRAINT "turno_box_sin_superposicion"
    EXCLUDE USING gist ("box_id" WITH =, tstzrange("inicio", "fin") WITH &&)
    WHERE ("estado" NOT IN ('cancelado', 'ausente') AND "box_id" IS NOT NULL);

ALTER TABLE "turno" ADD CONSTRAINT "turno_fin_posterior" CHECK ("fin" > "inicio");
ALTER TABLE "bloqueo_agenda" ADD CONSTRAINT "bloqueo_hasta_posterior" CHECK ("hasta" > "desde");
ALTER TABLE "horario_profesional" ADD CONSTRAINT "horario_dia_valido" CHECK ("dia_semana" BETWEEN 1 AND 7);
ALTER TABLE "horario_profesional" ADD CONSTRAINT "horario_rango_valido" CHECK ("hora_hasta" > "hora_desde");
ALTER TABLE "servicio" ADD CONSTRAINT "servicio_duracion_positiva" CHECK ("duracion_min" > 0);
ALTER TABLE "pago" ADD CONSTRAINT "pago_monto_positivo" CHECK ("monto" > 0);
ALTER TABLE "movimiento_caja" ADD CONSTRAINT "movimiento_monto_positivo" CHECK ("monto" > 0);
ALTER TABLE "prestacion_realizada" ADD CONSTRAINT "prestacion_pieza_fdi" CHECK ("pieza" IS NULL OR "pieza" BETWEEN 11 AND 85);
ALTER TABLE "plan_tratamiento_item" ADD CONSTRAINT "plan_item_pieza_fdi" CHECK ("pieza" IS NULL OR "pieza" BETWEEN 11 AND 85);
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_pieza_fdi" CHECK ("pieza" IS NULL OR "pieza" BETWEEN 11 AND 85);

-- Solo una caja abierta por consultorio
CREATE UNIQUE INDEX "uq_caja_abierta" ON "caja_sesion" ("consultorio_id") WHERE "cerrada_en" IS NULL;

-- Historia clínica inalterable (Ley 26.529): no se permite UPDATE ni DELETE de atenciones
CREATE FUNCTION bloquear_cambios_atencion() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'La historia clínica no se modifica: registrá una nueva atención';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER atencion_inalterable BEFORE UPDATE OR DELETE ON "atencion"
    FOR EACH ROW EXECUTE FUNCTION bloquear_cambios_atencion();

-- ---------------------------------------------------------------------
-- Vistas para reportes
-- ---------------------------------------------------------------------
CREATE VIEW v_saldo_paciente AS
SELECT p.id AS paciente_id, p.consultorio_id, p.apellido, p.nombre,
       COALESCE(d.debe, 0)  AS total_prestaciones,
       COALESCE(c.pago, 0)  AS total_pagado,
       COALESCE(d.debe, 0) - COALESCE(c.pago, 0) AS saldo
FROM paciente p
LEFT JOIN (SELECT a.paciente_id, SUM(pr.a_cargo_paciente) AS debe
           FROM prestacion_realizada pr JOIN atencion a ON a.id = pr.atencion_id
           GROUP BY a.paciente_id) d ON d.paciente_id = p.id
LEFT JOIN (SELECT paciente_id, SUM(monto) AS pago
           FROM pago WHERE NOT anulado GROUP BY paciente_id) c ON c.paciente_id = p.id;
