import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmpresasService } from './empresas.service';
import { Empresa } from './entities/empresa.entity';
import { Funcionario } from '../funcionarios/entities/funcionario.entity';

describe('EmpresasService', () => {
  let service: EmpresasService;

  const mockEmpresaRepo = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockFuncionarioRepo = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmpresasService,
        {
          provide: getRepositoryToken(Empresa),
          useValue: mockEmpresaRepo,
        },
        {
          provide: getRepositoryToken(Funcionario),
          useValue: mockFuncionarioRepo,
        },
      ],
    }).compile();

    service = module.get<EmpresasService>(EmpresasService);
    jest.clearAllMocks();
  });

  describe('criar', () => {
    const dto = {
      cnpj: '12345678000100',
      razaoSocial: 'Tech Solutions Ltda',
      nomeRepresentante: 'João da Silva',
      cpfRepresentante: '12345678900',
      email: 'joao@techsolutions.com',
      senha: 'senhaSegura123',
    };

    it('deve criar e salvar uma empresa com sucesso', async () => {
      mockEmpresaRepo.create.mockImplementation(
        (entidade: Partial<Empresa>) => entidade as Empresa,
      );
      mockEmpresaRepo.save.mockResolvedValue({ id: 'uuid-123', ...dto });

      const resultado = await service.criar(dto);

      expect(resultado).toHaveProperty('id');
      expect(resultado.cnpj).toBe(dto.cnpj);
      expect(mockEmpresaRepo.save).toHaveBeenCalled();
    });

    it('deve salvar o hash da senha, e não a senha original', async () => {
      mockEmpresaRepo.findOne.mockResolvedValue(null);

      await service.criar(dto);

      const [[entidade]] = mockEmpresaRepo.create.mock.calls as [[Empresa]];
      expect(entidade.senha).not.toBe(dto.senha);
      await expect(bcrypt.compare(dto.senha, entidade.senha)).resolves.toBe(
        true,
      );
    });

    it('deve lançar ConflictException (409) se CNPJ, CPF ou e-mail já existirem', async () => {
      mockEmpresaRepo.findOne.mockResolvedValue({ id: 'uuid-existente' });

      await expect(service.criar(dto)).rejects.toThrow(ConflictException);

      expect(mockEmpresaRepo.save).not.toHaveBeenCalled();
    });
  });
});
