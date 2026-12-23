import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmpresasService } from './empresas.service';
import { EmpresasController } from './empresas.controller';
import { Empresa } from './entities/empresa.entity';
import { Funcionario } from '../funcionarios/entities/funcionario.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Empresa, Funcionario])],
  controllers: [EmpresasController],
  providers: [EmpresasService],
})
export class EmpresasModule {}
