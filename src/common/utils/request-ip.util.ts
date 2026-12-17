import type { Request } from 'express';

export function obtenerIpOrigen(req: Request): string | undefined {
  const reenviado = req.headers['x-forwarded-for'];
  if (typeof reenviado === 'string') {
    return reenviado.split(',')[0]?.trim();
  }
  return req.ip || req.socket.remoteAddress;
}