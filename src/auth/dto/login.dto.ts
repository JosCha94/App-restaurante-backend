import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'numeroDocumento es obligatorio' })
  numeroDocumento!: string;

  @IsString()
  @MinLength(6, { message: 'password debe tener al menos 6 caracteres' })
  password!: string;
}