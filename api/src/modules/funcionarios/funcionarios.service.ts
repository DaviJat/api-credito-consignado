import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Funcionario } from './entities/funcionario.entity';
import { Empresa } from '../empresas/entities/empresa.entity';
import { CriarFuncionarioDto } from './dto/criar-funcionario.dto';
import { DataprevService } from '../dataprev/dataprev.service';
import { Emprestimo } from '../emprestimos/entities/emprestimo.entity';

@Injectable()
export class FuncionariosService {
  constructor(
    @InjectRepository(Funcionario)
    private readonly funcionarioRepo: Repository<Funcionario>,
    @InjectRepository(Empresa)
    private readonly empresaRepo: Repository<Empresa>,
    private readonly dataprevService: DataprevService,
    @InjectRepository(Emprestimo)
    private readonly emprestimoRepo: Repository<Emprestimo>,
  ) {}

  // Criar novo funcionário
  async criar(dto: CriarFuncionarioDto): Promise<Funcionario> {
    // validar CPF cruzado (único entre funcionários e representantes)
    const cpfExiste =
      (await this.funcionarioRepo.findOne({ where: { cpf: dto.cpf } })) ||
      (await this.empresaRepo.findOne({
        where: { cpfRepresentante: dto.cpf },
      }));
    if (cpfExiste) throw new ConflictException('CPF já cadastrado no sistema.'); // erro 409 - conflito de dados

    // validar E-mail cruzado (único entre funcionários e representantes)
    const emailExiste =
      (await this.funcionarioRepo.findOne({ where: { email: dto.email } })) ||
      (await this.empresaRepo.findOne({ where: { email: dto.email } }));
    if (emailExiste)
      throw new ConflictException('E-mail já cadastrado no sistema.'); // erro 409 - conflito de dados

    // validar Existência da Empresa
    const empresa = await this.empresaRepo.findOne({
      where: { id: dto.empresaId },
    });
    if (!empresa) throw new NotFoundException('Empresa não encontrada.');

    // salvar no banco com o hash da senha
    const senhaHash = await bcrypt.hash(dto.senha, 10);
    const novoFuncionario = this.funcionarioRepo.create({
      ...dto,
      senha: senhaHash,
    });
    return await this.funcionarioRepo.save(novoFuncionario);
  }

  // Autorizar consulta ao Dataprev por 24 horas
  async autorizarConsulta(funcionarioId: string) {
    // buscar funcionário por ID
    const funcionario = await this.funcionarioRepo.findOne({
      where: { id: funcionarioId },
    });

    // verificar se funcionário existe
    if (!funcionario) {
      throw new NotFoundException({ message: 'Funcionário não encontrado' });
    } // erro 404 - recurso não encontrado

    // verificar se funcionário já tem autorização ativa
    const dataExpiracao = new Date();
    dataExpiracao.setHours(dataExpiracao.getHours() + 24);

    // atualizar data de expiração da autorização
    funcionario.autorizacaoConsultaFim = dataExpiracao;
    await this.funcionarioRepo.save(funcionario);

    return {
      funcionarioId: funcionario.id,
      autorizado: true,
      expiraEm: dataExpiracao,
    };
  }

  // Verificar se funcionário tem autorização ativa para consulta ao Dataprev
  async verificarAutorizacaoAtiva(id: string): Promise<Funcionario> {
    const funcionario = await this.funcionarioRepo.findOne({
      where: { id },
      relations: {
        empresa: true,
      },
    });

    // verificar se funcionário existe
    if (!funcionario) {
      throw new NotFoundException({ message: 'Funcionário não encontrado' });
    } // erro 404 - recurso não encontrado

    // verifica se a data é nula OU se o momento atual já passou da data de validade
    if (
      !funcionario.autorizacaoConsultaFim ||
      new Date() > funcionario.autorizacaoConsultaFim
    ) {
      throw new ForbiddenException({
        message: 'Autorização de consulta ausente ou expirada',
      }); // erro 403 - acesso proibido
    }

    return funcionario;
  }

  // Obter dados da margem de crédito disponível para um funcionário
  async obterMargem(funcionarioId: string) {
    // valida funcionário e autorização - erros 403, 404
    const funcionario = await this.verificarAutorizacaoAtiva(funcionarioId);

    // calcular margem de crédito disponível para o funcionário
    const resultadoSoma = await this.emprestimoRepo
      .createQueryBuilder('emprestimo')
      .select('SUM(emprestimo.valorParcela)', 'total')
      .where('emprestimo.funcionarioId = :funcionarioId', { funcionarioId })
      .andWhere('emprestimo.status = :status', { status: 'aprovado' })
      .getRawOne<{ total: string | null }>();

    // a margem total é 35% do salário do funcionário
    const salario = Number(funcionario.salario);
    const margemTotal = salario * 0.35;

    // a margem utilizada é a soma do valor das parcelas de empréstimos aprovados (se houver) - resultado da query
    const margemUtilizada = Number(resultadoSoma?.total || 0);

    // a margem disponível é a diferença entre a margem total e a margem utilizada
    const margemDisponivel = margemTotal - margemUtilizada;

    // criar objeto de dados da margem
    const dadosMargem = {
      funcionarioId: funcionario.id,
      salario: Number(salario.toFixed(2)),
      margemTotal: Number(margemTotal.toFixed(2)),
      margemUtilizada: Number(margemUtilizada.toFixed(2)),
      margemDisponivel: Number(margemDisponivel.toFixed(2)),
    };

    return { funcionario, dadosMargem };
  }

  async consultarMargem(funcionarioId: string) {
    // valida funcionário, autorização ativa e traz a margem disponível
    const { funcionario, dadosMargem } = await this.obterMargem(funcionarioId);

    // verificar habilitação da empresa no Dataprev
    await this.dataprevService.verificarHabilitacaoEmpresa(
      funcionario.empresa.cnpj,
    ); // erros 422, 502

    return dadosMargem;
  }
}
