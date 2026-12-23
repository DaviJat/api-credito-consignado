import { IsOptional, IsUUID, IsEnum } from 'class-validator';
import { StatusEmprestimo } from '../entities/emprestimo.entity';

export class ListarEmprestimosDto {
  @IsOptional()
  @IsUUID(undefined, { message: 'ID do funcionário inválido' })
  funcionarioId?: string;

  @IsOptional()
  @IsEnum(StatusEmprestimo, { message: 'Status inválido' })
  status?: StatusEmprestimo;
}
