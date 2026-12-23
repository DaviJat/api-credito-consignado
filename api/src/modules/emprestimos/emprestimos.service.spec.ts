import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmprestimosService } from './emprestimos.service';
import { Emprestimo, StatusEmprestimo } from './entities/emprestimo.entity';
import { Parcela } from './entities/parcela.entity';
import { FuncionariosService } from '../funcionarios/funcionarios.service';
import { DataprevService } from '../dataprev/dataprev.service';
import { GatewayService } from '../gateway/gateway.service';

describe('EmprestimosService', () => {
  let service: EmprestimosService;

  // Mocks dos repositórios
  const mockEmprestimoRepo = {
    create: jest.fn(),
    save: jest.fn(),
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockParcelaRepo = {
    create: jest.fn(),
  };

  // Mocks dos serviços externos
  const mockFuncionariosService = {
    obterMargem: jest.fn(),
  };

  const mockDataprevService = {
    verificarHabilitacaoEmpresa: jest.fn(),
    consultarScore: jest.fn(),
  };

  const mockGatewayService = {
    processarPagamento: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmprestimosService,
        {
          provide: getRepositoryToken(Emprestimo),
          useValue: mockEmprestimoRepo,
        },
        {
          provide: getRepositoryToken(Parcela),
          useValue: mockParcelaRepo,
        },
        { provide: FuncionariosService, useValue: mockFuncionariosService },
        { provide: DataprevService, useValue: mockDataprevService },
        { provide: GatewayService, useValue: mockGatewayService },
      ],
    }).compile();

    service = module.get<EmprestimosService>(EmprestimosService);

    // Limpa os mocks antes de cada teste
    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('simular', () => {
    it('deve simular o empréstimo com sucesso dividindo em até 4 parcelas', async () => {
      mockFuncionariosService.obterMargem.mockResolvedValue({
        dadosMargem: { margemDisponivel: 1500 },
      });

      const dto = { funcionarioId: 'uuid', valorSolicitado: 1000 };
      const resultado = await service.simular(dto);

      expect(resultado.valorSolicitado).toBe(1000);
      expect(resultado.parcelas.length).toBe(4);
      expect(resultado.parcelas[3].numeroParcelas).toBe(4);
      expect(resultado.parcelas[3].valorParcela).toBe(250); // 1000 / 4
    });

    it('deve lançar BadRequestException se o valor exceder a margem', async () => {
      mockFuncionariosService.obterMargem.mockResolvedValue({
        dadosMargem: { margemDisponivel: 500 }, // Margem menor que o solicitado
      });

      const dto = { funcionarioId: 'uuid', valorSolicitado: 1000 };

      await expect(service.simular(dto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('solicitar', () => {
    const mockFuncionario = {
      cpf: '12345678900',
      salario: 5000,
      empresa: { cnpj: '12345678000100' },
    };
    const dto = {
      funcionarioId: 'uuid',
      valorSolicitado: 1000,
      numeroParcelas: 4,
    };

    beforeEach(() => {
      // Configuração base de sucesso para os mocks
      mockFuncionariosService.obterMargem.mockResolvedValue({
        funcionario: mockFuncionario,
        dadosMargem: { margemDisponivel: 1500 },
      });
      mockDataprevService.verificarHabilitacaoEmpresa.mockResolvedValue(
        undefined,
      );
      mockDataprevService.consultarScore.mockResolvedValue(700); // Score suficiente para salário 5000
      mockEmprestimoRepo.count.mockResolvedValue(1); // Tem 1 empréstimo ativo (limite é 3)
      mockGatewayService.processarPagamento.mockResolvedValue('aprovado');
      mockEmprestimoRepo.create.mockImplementation(
        (entidade: Partial<Emprestimo>) => entidade as Emprestimo,
      );
      mockParcelaRepo.create.mockImplementation(
        (entidade: Partial<Parcela>) => entidade as Parcela,
      );
      mockEmprestimoRepo.save.mockImplementation((entidade) =>
        Promise.resolve(entidade),
      );
    });

    it('deve aprovar e salvar o empréstimo se todas as regras passarem', async () => {
      const resultado = await service.solicitar(dto);

      expect(resultado.status).toBe(StatusEmprestimo.APROVADO);
      expect(resultado.motivoRejeicao).toBeNull();
      expect(resultado.parcelas.length).toBe(4);
      expect(mockEmprestimoRepo.save).toHaveBeenCalled();
    });

    it('deve rejeitar o empréstimo por score insuficiente', async () => {
      // Faixa salarial 5000 exige score >= 600. Vamos mockar 500.
      mockDataprevService.consultarScore.mockResolvedValue(500);

      const resultado = await service.solicitar(dto);

      expect(resultado.status).toBe(StatusEmprestimo.REJEITADO);
      expect(resultado.motivoRejeicao).toBe(
        'Score insuficiente para a faixa salarial',
      );
      expect(resultado.parcelas.length).toBe(0); // Não deve gerar parcelas
    });

    it('deve rejeitar o empréstimo por limite de empréstimos ativos atingido', async () => {
      mockEmprestimoRepo.count.mockResolvedValue(3); // Já possui 3 ativos

      const resultado = await service.solicitar(dto);

      expect(resultado.status).toBe(StatusEmprestimo.REJEITADO);
      expect(resultado.motivoRejeicao).toBe(
        'Limite de empréstimos ativos atingido',
      );
    });

    it('deve rejeitar o empréstimo por valor exceder a margem', async () => {
      mockFuncionariosService.obterMargem.mockResolvedValue({
        funcionario: mockFuncionario,
        dadosMargem: { margemDisponivel: 500 }, // Margem menor que o valor (1000)
      });

      const resultado = await service.solicitar(dto);

      expect(resultado.status).toBe(StatusEmprestimo.REJEITADO);
      expect(resultado.motivoRejeicao).toBe('Valor excede a margem disponível');
    });

    it('deve rejeitar o empréstimo se o gateway recusar o pagamento', async () => {
      mockGatewayService.processarPagamento.mockResolvedValue('recusado');

      const resultado = await service.solicitar(dto);

      expect(resultado.status).toBe(StatusEmprestimo.REJEITADO);
      expect(resultado.motivoRejeicao).toBe('Pagamento recusado pelo gateway');
    });

    it('deve salvar com status erro_processamento se o gateway falhar (timeout/503)', async () => {
      // Simulando a falha do gateway que lança uma exceção
      mockGatewayService.processarPagamento.mockRejectedValue(
        new Error('Gateway down'),
      );

      const resultado = await service.solicitar(dto);

      expect(resultado.status).toBe(StatusEmprestimo.ERRO_PROCESSAMENTO);
      expect(resultado.motivoRejeicao).toBeNull();
    });
  });

  describe('solicitar - falhas de infraestrutura', () => {
    const mockFuncionario = {
      cpf: '12345678900',
      salario: 5000,
      empresa: { cnpj: '12345678000100' },
    };
    const dto = {
      funcionarioId: 'uuid',
      valorSolicitado: 1000,
      numeroParcelas: 4,
    };

    it('não deve salvar o empréstimo se o Dataprev estiver indisponível (exceção deve subir)', async () => {
      mockFuncionariosService.obterMargem.mockResolvedValue({
        funcionario: mockFuncionario,
        dadosMargem: { margemDisponivel: 1500 },
      });
      // Simulando que o Dataprev lançou um erro (ex: 502 Bad Gateway)
      mockDataprevService.verificarHabilitacaoEmpresa.mockRejectedValue(
        new Error('Dataprev down'),
      );

      await expect(service.solicitar(dto)).rejects.toThrow('Dataprev down');

      // Garante que o banco de dados não foi tocado
      expect(mockEmprestimoRepo.create).not.toHaveBeenCalled();
      expect(mockEmprestimoRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('listar', () => {
    it('deve listar os empréstimos encapsulados na propriedade "data"', async () => {
      const mockEmprestimos = [{ id: '1' }, { id: '2' }];
      mockEmprestimoRepo.find.mockResolvedValue(mockEmprestimos);

      const resultado = await service.listar({});

      expect(resultado.data).toHaveLength(2);
      expect(mockEmprestimoRepo.find).toHaveBeenCalled();
    });

    it('deve repassar os filtros corretamente para o TypeORM', async () => {
      mockEmprestimoRepo.find.mockResolvedValue([]);

      const filtros = {
        funcionarioId: 'id-123',
        status: StatusEmprestimo.APROVADO,
      };

      await service.listar(filtros);

      // Garante que o objeto "where" foi montado e passado da forma certa
      expect(mockEmprestimoRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: filtros,
        }),
      );
    });
  });

  describe('detalhar', () => {
    it('deve retornar o empréstimo caso ele exista', async () => {
      const mockEmprestimo = { id: 'uuid-valido', parcelas: [] };
      mockEmprestimoRepo.findOne.mockResolvedValue(mockEmprestimo);

      const resultado = await service.detalhar('uuid-valido');

      expect(resultado.id).toBe('uuid-valido');
      expect(mockEmprestimoRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'uuid-valido' } }),
      );
    });

    it('deve lançar NotFoundException se o empréstimo não for encontrado', async () => {
      // Simulando banco retornando vazio
      mockEmprestimoRepo.findOne.mockResolvedValue(null);

      // Testa se o serviço converte o vazio em erro 404
      await expect(service.detalhar('id-inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
