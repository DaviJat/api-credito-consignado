import { Test, TestingModule } from '@nestjs/testing';
import { BadGatewayException } from '@nestjs/common';
import { GatewayService } from './gateway.service';

global.fetch = jest.fn();

describe('GatewayService', () => {
  let service: GatewayService;
  beforeAll(() => {
    jest.useFakeTimers();
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GatewayService],
    }).compile();

    service = module.get<GatewayService>(GatewayService);
    jest.clearAllMocks();
  });

  describe('processarPagamento', () => {
    it('deve retornar "aprovado" no cenário saudável', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ status: 'aprovado' }),
      });

      const resultado = await service.processarPagamento(1000, '12345678900');
      expect(resultado).toBe('aprovado');
    });

    it('deve retornar "recusado" se o mock rejeitar o pagamento', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ status: 'recusado' }),
      });

      const resultado = await service.processarPagamento(1000, '12345678900');
      expect(resultado).toBe('recusado');
    });

    it('deve lançar BadGatewayException (502) se a rede falhar', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(
        new Error('Network failure'),
      );

      await expect(service.processarPagamento(1000, '123')).rejects.toThrow(
        BadGatewayException,
      );
    });
  });
});
