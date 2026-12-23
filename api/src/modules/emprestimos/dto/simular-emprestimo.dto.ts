import { IsUUID, IsNumber, Min } from 'class-validator';

export class SimularEmprestimoDto {
  @IsUUID(undefined, { message: 'ID do funcionário inválido' })
  funcionarioId!: string;

  @IsNumber({}, { message: 'O valor solicitado deve ser um número' })
  @Min(0.01, { message: 'O valor solicitado deve ser maior que zero' })
  valorSolicitado!: number;
}
