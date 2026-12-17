import { IsNotEmpty, IsObject, IsString } from 'class-validator';

export class ActualizarContenidoDto {
  @IsString()
  @IsNotEmpty()
  titulo!: string;

  @IsObject()
  contenido!: Record<string, unknown>;
}