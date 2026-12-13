import "server-only";
import { db } from "./db";

/** Totales de una sesión de caja: por medio de pago y efectivo esperado en el cajón. */
export async function resumenCaja(cajaId: string) {
  const caja = await db.cajaSesion.findUniqueOrThrow({ where: { id: cajaId } });
  const grupos = await db.movimientoCaja.groupBy({ by: ["tipo", "medio"], where: { cajaSesionId: cajaId, anulado: false }, _sum: { monto: true } });
  const porMedio: Record<string, { ingresos: number; egresos: number }> = {};
  for (const g of grupos) {
    porMedio[g.medio] ??= { ingresos: 0, egresos: 0 };
    porMedio[g.medio][g.tipo === "ingreso" ? "ingresos" : "egresos"] += Number(g._sum.monto ?? 0);
  }
  const ingresos = Object.values(porMedio).reduce((a, m) => a + m.ingresos, 0);
  const egresos = Object.values(porMedio).reduce((a, m) => a + m.egresos, 0);
  const efectivo = porMedio.efectivo ?? { ingresos: 0, egresos: 0 };
  const efectivoEsperado = Number(caja.saldoInicial) + efectivo.ingresos - efectivo.egresos;
  return { porMedio, ingresos, egresos, efectivoEsperado };
}
