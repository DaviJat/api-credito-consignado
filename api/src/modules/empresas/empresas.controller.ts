import { Controller, Post, Body } from '@nestjs/common';
import { EmpresasService } from './empresas.service';
import { CriarEmpresaDto } from './dto/criar-empresa.dto';

@Controller('empresas')
export class EmpresasController {
  constructor(private readonly empresasService: EmpresasService) {}

  @Post()
  async criar(@Body() criarEmpresaDto: CriarEmpresaDto) {
    return await this.empresasService.criar(criarEmpresaDto);
  }
}
