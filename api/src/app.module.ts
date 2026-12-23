import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EmpresasModule } from './modules/empresas/empresas.module';
import { FuncionariosModule } from './modules/funcionarios/funcionarios.module';
import { DataprevModule } from './modules/dataprev/dataprev.module';
import { EmprestimosModule } from './modules/emprestimos/emprestimos.module';
import { GatewayModule } from './modules/gateway/gateway.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      autoLoadEntities: true, // carregar as entidades automaticamente (desenvolvimento)
      synchronize: true, // criar as tabelas automaticamente com base nas entidades (desenvolvimento)
    }),
    EmpresasModule,
    FuncionariosModule,
    DataprevModule,
    EmprestimosModule,
    GatewayModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
