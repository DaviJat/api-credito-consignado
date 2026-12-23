import { Test, TestingModule } from '@nestjs/testing';
import {
  BadGatewayException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataprevService } from './dataprev.service';

// Mock do fetch global
global.fetch = jest.fn();

describe('DataprevService', () => {
  let service: DataprevService;
  beforeAll(() => {
    jest.useFakeTimers();
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DataprevService],
    }).compile();

    service = module.get<DataprevService>(DataprevService);
    jest.clearAllMocks();
  });

  describe('verificarHabilitacaoEmpresa', () => {
    it('deve passar sem erros se a empresa estiver habilitada', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ habilitada: true }),
      });

      await expect(
        service.verificarHabilitacaoEmpresa('123'),
      ).resolves.not.toThrow();
    });

    it('deve lançar UnprocessableEntityException (422) se não estiver habilitada', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ habilitada: false }),
      });

      await expect(
        service.verificarHabilitacaoEmpresa('12345678000000'),
      ).rejects.toThrow(UnprocessableEntityException);
    });

    it('deve lançar BadGatewayException (502) se o serviço cair', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false, // Simula HTTP 503 do mock
      });

      await expect(service.verificarHabilitacaoEmpresa('123')).rejects.toThrow(
        BadGatewayException,
      );
    });

    it('deve lançar BadGatewayException (502) em caso de timeout de rede', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(
        new Error('FetchTimeoutError'),
      );

      await expect(service.verificarHabilitacaoEmpresa('123')).rejects.toThrow(
        BadGatewayException,
      );
    });
  });
});
