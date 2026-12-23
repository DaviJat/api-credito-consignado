import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FuncionariosService } from './funcionarios.service';
import { Funcionario } from './entities/funcionario.entity';
import { Empresa } from '../empresas/entities/empresa.entity';
import { Emprestimo } from '../emprestimos/entities/emprestimo.entity';
import { DataprevService } from '../dataprev/dataprev.service';

describe('FuncionariosService', () => {
  let service: FuncionariosService;

  const mockFuncionarioRepo = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockEmpresaRepo = {
    findOne: jest.fn(),
  };

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getRawOne: jest.fn(),
  };

  const mockEmprestimoRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  const mockDataprevService = {
    verificarHabilitacaoEmpresa: jest.fn(),
    consultarScore: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FuncionariosService,
        {
          provide: getRepositoryToken(Funcionario),
          useValue: mockFuncionarioRepo,
        },
        { provide: getRepositoryToken(Empresa), useValue: mockEmpresaRepo },
        {
          provide: getRepositoryToken(Emprestimo),
          useValue: mockEmprestimoRepo,
        },
        { provide: DataprevService, useValue: mockDataprevService },
      ],
    }).compile();

    service = module.get<FuncionariosService>(FuncionariosService);
    jest.clearAllMocks();
  });

  describe('criar', () => {
    const dto = {
      nomeCompleto: 'Maria Oliveira',
      cpf: '98765432100',
      email: 'maria@email.com',
      senha: 'senhaSegura123',
      salario: 5000,
      empresaId: 'uuid-empresa',
    };

    it('deve lançar NotFoundException se a empresa não existir', async () => {
      mockEmpresaRepo.findOne.mockResolvedValue(null);

      await expect(service.criar(dto)).rejects.toThrow(NotFoundException);
    });

    it('deve lançar ConflictException se o CPF ou e-mail já estiverem em uso', async () => {
      mockEmpresaRepo.findOne.mockResolvedValue({ id: 'uuid-empresa' });
      mockFuncionarioRepo.create.mockImplementation(
        (e: Partial<Funcionario>) => e as Funcionario,
      );

      const erroDuplicidade = new Error() as Error & { code: string };
      erroDuplicidade.code = '23505'; // Código de violação de unique constraint do PostgreSQL
      mockFuncionarioRepo.save.mockRejectedValue(erroDuplicidade);

      await expect(service.criar(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('obterMargem', () => {
    it('deve lançar ForbiddenException se a autorização não existir ou estiver expirada', async () => {
      // Data de ontem
      const ontem = new Date();
      ontem.setDate(ontem.getDate() - 1);

      mockFuncionarioRepo.findOne.mockResolvedValue({
        id: 'uuid-func',
        autorizacaoConsultaFim: ontem, // Expirado
      });

      await expect(service.obterMargem('uuid-func')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('deve calcular a margem perfeitamente abatendo os empréstimos ativos', async () => {
      const amanha = new Date();
      amanha.setDate(amanha.getDate() + 1);

      const mockFuncionario = {
        id: 'uuid-func',
        salario: 5000,
        autorizacaoConsultaFim: amanha,
      };

      mockFuncionarioRepo.findOne.mockResolvedValue(mockFuncionario);

      mockQueryBuilder.getRawOne.mockResolvedValue({ total: 350 });

      const { dadosMargem } = await service.obterMargem('uuid-func');

      expect(dadosMargem.salario).toBe(5000);
      expect(dadosMargem.margemTotal).toBe(1750);
      expect(dadosMargem.margemUtilizada).toBe(350);
      expect(dadosMargem.margemDisponivel).toBe(1400);
    });
  });
});
