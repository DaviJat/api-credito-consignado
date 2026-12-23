import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Empresa } from './entities/empresa.entity';
import { Funcionario } from '../funcionarios/entities/funcionario.entity';
import { CriarEmpresaDto } from './dto/criar-empresa.dto';

@Injectable()
export class EmpresasService {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepo: Repository<Empresa>,
    @InjectRepository(Funcionario)
    private readonly funcionarioRepo: Repository<Funcionario>,
  ) {}

  async criar(dto: CriarEmpresaDto): Promise<Empresa> {
    // validar CNPJ único
    const cnpjExiste = await this.empresaRepo.findOne({
      where: { cnpj: dto.cnpj },
    });
    if (cnpjExiste)
      throw new ConflictException('CNPJ já cadastrado no sistema.'); // erro 409 - conflito de dados

    // validar CPF cruzado (único entre representantes e funcionários)
    const cpfExiste =
      (await this.empresaRepo.findOne({
        where: { cpfRepresentante: dto.cpfRepresentante },
      })) ||
      (await this.funcionarioRepo.findOne({
        where: { cpf: dto.cpfRepresentante },
      }));
    if (cpfExiste) throw new ConflictException('CPF já cadastrado no sistema.'); // erro 409 - conflito de dados

    // validar E-mail cruzado (único entre representantes e funcionários)
    const emailExiste =
      (await this.empresaRepo.findOne({ where: { email: dto.email } })) ||
      (await this.funcionarioRepo.findOne({ where: { email: dto.email } }));
    if (emailExiste)
      throw new ConflictException('E-mail já cadastrado no sistema.'); // erro 409 - conflito de dados

    // salvar no banco com o hash da senha
    const senhaHash = await bcrypt.hash(dto.senha, 10);
    const novaEmpresa = this.empresaRepo.create({
      ...dto,
      senha: senhaHash,
    });
    return await this.empresaRepo.save(novaEmpresa);
  }
}
