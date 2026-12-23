import { IsString, Length, IsEmail } from 'class-validator';

export class CriarEmpresaDto {
  @IsString()
  @Length(14, 14, { message: 'CNPJ deve ter 14 dígitos' })
  cnpj!: string;

  @IsString()
  razaoSocial!: string;

  @IsString()
  nomeRepresentante!: string;

  @IsString()
  @Length(11, 11, { message: 'CPF do representante deve ter 11 dígitos' })
  cpfRepresentante!: string;

  @IsEmail({}, { message: 'E-mail inválido' })
  email!: string;

  @IsString()
  @Length(6, 20)
  senha!: string;
}
