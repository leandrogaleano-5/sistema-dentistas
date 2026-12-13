import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, leerSesion } from "@/lib/session";

// Chequeo optimista: sin sesión válida, al login. La autorización real se hace en cada página y acción.
export async function proxy(request: NextRequest) {
  const sesion = await leerSesion(request.cookies.get(COOKIE_SESION)?.value);
  if (!sesion) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|turnos|api/publico|_next/static|_next/image|favicon.ico).*)"],
};
