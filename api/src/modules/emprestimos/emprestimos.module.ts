import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmprestimosService } from './emprestimos.service';
import { EmprestimosController } from './emprestimos.controller';
import { Emprestimo } from './entities/emprestimo.entity';
import { Parcela } from './entities/parcela.entity';
import { FuncionariosModule } from '../funcionarios/funcionarios.module';
import { DataprevModule } from '../dataprev/dataprev.module';
import { GatewayModule } from '../gateway/gateway.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Emprestimo, Parcela]),
    FuncionariosModule,
    DataprevModule,
    GatewayModule,
  ],
  controllers: [EmprestimosController],
  providers: [EmprestimosService],
})
export class EmprestimosModule {}
