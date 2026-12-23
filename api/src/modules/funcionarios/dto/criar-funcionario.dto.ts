import { IsString, Length, IsEmail, IsNumber, IsUUID } from 'class-validator';

export class CriarFuncionarioDto {
  @IsString()
  nomeCompleto!: string;

  @IsString()
  @Length(11, 11, { message: 'CPF deve ter 11 dígitos' })
  cpf!: string;

  @IsEmail({}, { message: 'E-mail inválido' })
  email!: string;

  @IsString()
  @Length(6, 20)
  senha!: string;

  @IsNumber()
  salario!: number;

  @IsUUID('4', { message: 'ID da empresa inválido' })
  empresaId!: string;
}
