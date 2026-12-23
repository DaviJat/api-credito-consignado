import { IsUUID, IsNumber, Min, IsInt, Max } from 'class-validator';

export class SolicitarEmprestimoDto {
  @IsUUID(undefined, { message: 'ID do funcionário inválido' })
  funcionarioId!: string;

  @IsNumber({}, { message: 'O valor solicitado deve ser um número' })
  @Min(0.01, { message: 'O valor solicitado deve ser maior que zero' })
  valorSolicitado!: number;

  @IsInt({ message: 'O número de parcelas deve ser inteiro' })
  @Min(1)
  @Max(4)
  numeroParcelas!: number;
}
