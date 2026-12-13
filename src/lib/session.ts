// Sesión firmada en cookie (sin dependencias de base). Se usa también desde proxy.ts.
import { SignJWT, jwtVerify } from "jose";

export const COOKIE_SESION = "sesion";
const DURACION_HORAS = 12;

export type DatosSesion = {
  usuarioId: string;
  consultorioId: string;
  rol: "admin" | "profesional" | "recepcion";
  nombre: string;
  profesionalId: string | null;
};

function clave() {
  const secreto = process.env.SESSION_SECRET;
  if (!secreto || secreto.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  return new TextEncoder().encode(secreto);
}

export async function firmarSesion(datos: DatosSesion) {
  return new SignJWT(datos)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACION_HORAS}h`)
    .sign(clave());
}

export async function leerSesion(token: string | undefined): Promise<DatosSesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clave());
    return payload as unknown as DatosSesion;
  } catch {
    return null;
  }
}

export const opcionesCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: DURACION_HORAS * 3600,
};
