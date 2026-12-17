import { TipoDocumento } from '@prisma/client';

const DNI_REGEX = /^\d{8}$/;
const CE_REGEX = /^[A-Z0-9]{9,12}$/;

export function validarFormatoNumeroDocumento(
  tipoDocumento: TipoDocumento,
  numeroDocumento: string,
): boolean {
  if (tipoDocumento === TipoDocumento.DNI) {
    return DNI_REGEX.test(numeroDocumento);
  }
  return CE_REGEX.test(numeroDocumento.toUpperCase());
}

export function normalizarNumeroDocumento(
  tipoDocumento: TipoDocumento,
  numeroDocumento: string,
): string {
  const valor = numeroDocumento.trim();
  if (tipoDocumento === TipoDocumento.CE) {
    return valor.toUpperCase();
  }
  return valor;
}