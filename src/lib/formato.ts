// Formatos para Argentina. El servidor corre en UTC; todo se muestra en hora de Buenos Aires.
export const ZONA = "America/Argentina/Buenos_Aires";
const OFFSET = "-03:00"; // Argentina no usa horario de verano

const fmtPesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
export function pesos(valor: number | string | { toString(): string } | null | undefined) {
  return fmtPesos.format(Number(valor ?? 0));
}

export function fecha(d: Date | null | undefined) {
  if (!d) return "";
  return new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

/** Para columnas DATE (sin hora), que Prisma devuelve a medianoche UTC. */
export function fechaSola(d: Date | null | undefined) {
  if (!d) return "";
  return new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

export function hora(d: Date) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

export function fechaHora(d: Date | null | undefined) {
  if (!d) return "";
  return `${fecha(d)} ${hora(d)}`;
}

export function diaLargo(d: Date) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" }).format(d);
}

/** "2026-12-13" del día actual (o de d) en Buenos Aires. */
export function isoDia(d: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d);
}

/** Instante a partir de fecha "AAAA-MM-DD" y hora "HH:MM" locales. */
export function instanteLocal(dia: string, hhmm: string) {
  return new Date(`${dia}T${hhmm}:00${OFFSET}`);
}

export function inicioDelDia(dia: string) {
  return instanteLocal(dia, "00:00");
}

export function sumarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 1 = lunes … 7 = domingo, para un día "AAAA-MM-DD". */
export function diaSemana(dia: string) {
  const d = new Date(`${dia}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function edad(nacimiento: Date | null | undefined) {
  if (!nacimiento) return null;
  const hoy = isoDia();
  const n = nacimiento.toISOString().slice(0, 10);
  let años = Number(hoy.slice(0, 4)) - Number(n.slice(0, 4));
  if (hoy.slice(5) < n.slice(5)) años--;
  return años;
}

export const ETIQUETA_ESTADO_TURNO: Record<string, string> = {
  reservado: "Reservado",
  confirmado: "Confirmado",
  en_sala: "En sala",
  atendido: "Atendido",
  ausente: "Ausente",
  cancelado: "Cancelado",
};

export const ETIQUETA_MEDIO: Record<string, string> = {
  efectivo: "Efectivo",
  debito: "Débito",
  credito: "Crédito",
  transferencia: "Transferencia",
  mercado_pago: "Mercado Pago",
  obra_social: "Obra social",
  otro: "Otro",
};

export const ETIQUETA_TIPO_ARCHIVO: Record<string, string> = {
  radiografia: "Radiografía",
  foto: "Foto",
  estudio: "Estudio",
  consentimiento: "Consentimiento",
  receta: "Receta",
  otro: "Otro",
};

export const ETIQUETA_CARA: Record<string, string> = {
  oclusal: "Oclusal",
  mesial: "Mesial",
  distal: "Distal",
  vestibular: "Vestibular",
  lingual_palatina: "Lingual/Palatina",
  completa: "Completa",
};
