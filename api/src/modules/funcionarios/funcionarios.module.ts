import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FuncionariosService } from './funcionarios.service';
import { FuncionariosController } from './funcionarios.controller';
import { Funcionario } from './entities/funcionario.entity';
import { Empresa } from '../empresas/entities/empresa.entity';
import { Emprestimo } from '../emprestimos/entities/emprestimo.entity';
import { Parcela } from '../emprestimos/entities/parcela.entity';
import { DataprevModule } from '../dataprev/dataprev.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Funcionario, Empresa, Emprestimo, Parcela]),
    DataprevModule,
  ],
  controllers: [FuncionariosController],
  providers: [FuncionariosService],
  exports: [FuncionariosService],
})
export class FuncionariosModule {}
