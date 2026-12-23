import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FuncionariosService } from './funcionarios.service';
import { CriarFuncionarioDto } from './dto/criar-funcionario.dto';

@Controller('funcionarios')
export class FuncionariosController {
  constructor(private readonly funcionariosService: FuncionariosService) {}

  @Post()
  async criar(@Body() criarFuncionarioDto: CriarFuncionarioDto) {
    return await this.funcionariosService.criar(criarFuncionarioDto);
  }

  @Post(':funcionarioId/autorizacao-consulta')
  @HttpCode(200)
  async autorizarConsulta(
    @Param('funcionarioId', ParseUUIDPipe) funcionarioId: string,
  ) {
    return await this.funcionariosService.autorizarConsulta(funcionarioId);
  }

  @Get(':funcionarioId/margem')
  @HttpCode(200)
  async consultarMargem(
    @Param('funcionarioId', ParseUUIDPipe) funcionarioId: string,
  ) {
    return await this.funcionariosService.consultarMargem(funcionarioId);
  }
}
