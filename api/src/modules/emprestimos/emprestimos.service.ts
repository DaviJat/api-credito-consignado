import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { FuncionariosService } from '../funcionarios/funcionarios.service';
import { SimularEmprestimoDto } from './dto/simular-emprestimo.dto';
import { SolicitarEmprestimoDto } from './dto/solicitar-emprestimo.dto';
import { ListarEmprestimosDto } from './dto/listar-emprestimos.dto';
import { DataprevService } from '../dataprev/dataprev.service';
import { GatewayService } from '../gateway/gateway.service';
import { Parcela } from './entities/parcela.entity';
import { Emprestimo, StatusEmprestimo } from './entities/emprestimo.entity';

@Injectable()
export class EmprestimosService {
  constructor(
    @InjectRepository(Emprestimo)
    private readonly emprestimoRepo: Repository<Emprestimo>,
    @InjectRepository(Parcela)
    private readonly parcelaRepo: Repository<Parcela>,
    private readonly funcionariosService: FuncionariosService,
    private readonly dataprevService: DataprevService,
    private readonly gatewayService: GatewayService,
  ) {}

  // simular empréstimo: valida funcionário, autorização ativa, margem disponível e calcula parcelas
  async simular(dto: SimularEmprestimoDto) {
    // valida funcionário, autorização ativa e traz a margem disponível (não verifica habilitação da empresa no Dataprev)
    const { dadosMargem } = await this.funcionariosService.obterMargem(
      dto.funcionarioId,
    ); // erros 403, 404

    // verificar se o valor solicitado não excede a margem disponível
    if (dto.valorSolicitado > dadosMargem.margemDisponivel) {
      throw new BadRequestException({
        message: 'Valor solicitado excede a margem disponível',
      }); // erro 400 - solicitação inválida
    }

    // calcular as parcelas (1 a 4) e o valor de cada parcela
    const parcelas: { numeroParcelas: number; valorParcela: number }[] = [];
    for (let i = 1; i <= 4; i++) {
      parcelas.push({
        numeroParcelas: i,
        valorParcela: Number((dto.valorSolicitado / i).toFixed(2)),
      });
    }

    return {
      funcionarioId: dto.funcionarioId,
      valorSolicitado: Number(dto.valorSolicitado.toFixed(2)),
      margemDisponivel: dadosMargem.margemDisponivel,
      parcelas,
    };
  }

  // solicitar empréstimo: valida funcionário, autorização ativa, margem disponível, conta empréstimos ativos,
  // verifica score, processa pagamento e cria o empréstimo com as parcelas (se aprovado)
  async solicitar(dto: SolicitarEmprestimoDto) {
    // valida funcionário, autorização ativa e traz a margem disponível (1,2)
    const { funcionario, dadosMargem } =
      await this.funcionariosService.obterMargem(dto.funcionarioId);

    // verifica habilitação da empresa no e-consignado (dataprev) (3)
    await this.dataprevService.verificarHabilitacaoEmpresa(
      funcionario.empresa.cnpj,
    );

    // busca score do funcionário no dataprev
    const score = await this.dataprevService.consultarScore(funcionario.cpf);

    // conta empréstimos ativos
    const emprestimosAtivos = await this.emprestimoRepo.count({
      where: {
        funcionarioId: dto.funcionarioId,
        status: StatusEmprestimo.APROVADO,
      },
    });

    // variáveis de controle de status
    let statusFinal = StatusEmprestimo.APROVADO;
    let motivoRejeicao: string | null = null;

    // verifica margem disponível, limite de empréstimos ativos e score suficiente para a faixa salarial
    if (!this.validarScoreFaixaSalarial(score, Number(funcionario.salario))) {
      statusFinal = StatusEmprestimo.REJEITADO;
      motivoRejeicao = 'Score insuficiente para a faixa salarial'; // score suficiente para a faixa salarial (4)
    } else if (dto.valorSolicitado > dadosMargem.margemDisponivel) {
      statusFinal = StatusEmprestimo.REJEITADO;
      motivoRejeicao = 'Valor excede a margem disponível'; // margem disponível (5)
    } else if (emprestimosAtivos >= 3) {
      statusFinal = StatusEmprestimo.REJEITADO;
      motivoRejeicao = 'Limite de empréstimos ativos atingido'; // limite de empréstimos ativos (6)
    }

    // processamento do pagamento via gateway (7)
    if (statusFinal === StatusEmprestimo.APROVADO) {
      try {
        const statusGateway = await this.gatewayService.processarPagamento(
          dto.valorSolicitado,
          funcionario.cpf,
        );

        // gateway-rejected
        if (statusGateway === 'recusado') {
          statusFinal = StatusEmprestimo.REJEITADO;
          motivoRejeicao = 'Pagamento recusado pelo gateway';
        }
      } catch {
        // gateway-down (timeout ou indisponibilidade)
        statusFinal = StatusEmprestimo.ERRO_PROCESSAMENTO;
      }
    }

    // calcula o valor da parcela e cria o empréstimo
    const valorParcela = Number(
      (dto.valorSolicitado / dto.numeroParcelas).toFixed(2),
    );
    const emprestimo = this.emprestimoRepo.create({
      funcionarioId: dto.funcionarioId,
      valorSolicitado: dto.valorSolicitado,
      numeroParcelas: dto.numeroParcelas,
      valorParcela,
      status: statusFinal,
      motivoRejeicao,
      parcelas: [],
    });

    // se aprovado, gera as parcelas com vencimento mensal a partir da data atual
    if (statusFinal !== StatusEmprestimo.REJEITADO) {
      const hoje = new Date();
      // adiciona as parcelas ao empréstimo antes de salvar para garantir a transação única
      for (let i = 1; i <= dto.numeroParcelas; i++) {
        emprestimo.parcelas.push(
          this.parcelaRepo.create({
            numero: i,
            valor: valorParcela,
            dataVencimento: this.calcularDataVencimento(hoje, i),
          }),
        );
      }
    }

    // salva o emprestimo no banco de dados e retorna o resultado
    return await this.emprestimoRepo.save(emprestimo);
  }

  // lista empréstimos com filtros opcionais
  async listar(filtros: ListarEmprestimosDto) {
    // constrói o objeto de filtros para a consulta no banco de dados
    const where: FindOptionsWhere<Emprestimo> = {};

    // filtrar por funcionário, se fornecido
    if (filtros.funcionarioId) {
      where.funcionarioId = filtros.funcionarioId;
    }
    // filtrar por status, se fornecido
    if (filtros.status) {
      where.status = filtros.status;
    }

    // busca os empréstimos no banco de dados aplicando os filtros e ordenando por data de criação (mais recentes primeiro)
    const emprestimos = await this.emprestimoRepo.find({
      where,
      relations: {
        parcelas: true,
      },
      order: { createdAt: 'DESC' },
    });

    return { data: emprestimos };
  }

  // detalha um empréstimo específico buscando pelo id
  async detalhar(id: string) {
    // busca o empréstimo no banco de dados pelo id, incluindo as parcelas relacionadas
    const emprestimo = await this.emprestimoRepo.findOne({
      where: { id },
      relations: {
        parcelas: true,
      },
    });

    if (!emprestimo) {
      throw new NotFoundException({ message: 'Empréstimo não encontrado' }); // erro 404 - recurso não encontrado
    }

    return emprestimo;
  }

  // helper: calcula a data de vencimento da parcela adicionando meses à data base
  private calcularDataVencimento(dataBase: Date, meses: number): string {
    const d = new Date(dataBase.getTime());
    d.setMonth(d.getMonth() + meses);
    if (d.getDate() !== dataBase.getDate()) d.setDate(0); // corrige bordas de mês (ex: 31 jan -> 28 fev)
    return d.toISOString().split('T')[0];
  }

  // helper: tabela de score x salário para validar se o funcionário tem um score mínimo para a faixa salarial
  private validarScoreFaixaSalarial(score: number, salario: number): boolean {
    if (salario <= 2000) return score >= 400;
    if (salario <= 4000) return score >= 500;
    if (salario <= 8000) return score >= 600;
    if (salario <= 12000) return score >= 700;
    return score >= 800;
  }
}
