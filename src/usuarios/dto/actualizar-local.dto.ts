import { IsInt, Min, ValidateIf } from 'class-validator';

export class ActualizarLocalUsuarioDto {
  @ValidateIf((_, valor) => valor !== null)
  @IsInt()
  @Min(1)
  localId!: number | null;
}