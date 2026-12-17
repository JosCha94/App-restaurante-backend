import { randomBytes } from 'node:crypto';

export function generarCodigoPedido(): string {
  const fecha = new Date();
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  const sufijo = randomBytes(3).toString('hex').toUpperCase();
  return `PED-${y}${m}${d}-${sufijo}`;
}