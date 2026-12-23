import {
  Controller,
  Post,
  Body,
  HttpCode,
  Param,
  Get,
  Query,
} from '@nestjs/common';
import { EmprestimosService } from './emprestimos.service';
import { SimularEmprestimoDto } from './dto/simular-emprestimo.dto';
import { SolicitarEmprestimoDto } from './dto/solicitar-emprestimo.dto';
import { ListarEmprestimosDto } from './dto/listar-emprestimos.dto';

@Controller('emprestimos')
export class EmprestimosController {
  constructor(private readonly emprestimosService: EmprestimosService) {}

  @Post('simular')
  @HttpCode(200)
  async simular(@Body() dto: SimularEmprestimoDto) {
    return await this.emprestimosService.simular(dto);
  }

  @Post()
  async solicitar(@Body() dto: SolicitarEmprestimoDto) {
    return await this.emprestimosService.solicitar(dto);
  }

  @Get()
  async listar(@Query() filtros: ListarEmprestimosDto) {
    return await this.emprestimosService.listar(filtros);
  }

  @Get(':id')
  async detalhar(@Param('id') id: string) {
    return await this.emprestimosService.detalhar(id);
  }
}
