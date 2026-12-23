import {
  Injectable,
  BadGatewayException,
  UnprocessableEntityException,
} from '@nestjs/common';

@Injectable()
export class DataprevService {
  // simula a chamada ao serviço externo da Dataprev para verificar se a empresa está habilitada no e-consignado
  async verificarHabilitacaoEmpresa(cnpj: string): Promise<void> {
    const baseUrl =
      process.env.DATAPREV_BASE_URL ?? 'http://localhost:3001/dataprev';

    try {
      // timeout de 3 segundos para chamadas externas (dataprev e gateway)
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      // dataprev-slow
      const response = await fetch(`${baseUrl}/empresa/${cnpj}/status`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);

      // dataprev-down
      if (!response.ok) {
        throw new BadGatewayException({ message: 'Dataprev indisponível' });
      } // erro 502 - bad gateway

      // retorno do dataprev: { cnpj: string, habilitada: boolean }
      const data = await (response.json() as Promise<{
        cnpj: string;
        habilitada: boolean;
      }>);

      // empresa não habilitada no e-consignado
      if (!data.habilitada) {
        throw new UnprocessableEntityException({
          message: 'Empresa não habilitada no e-Consignado',
        }); // erro 422 - entidade não processável
      }
    } catch (error) {
      // impede que o erro 422 seja mascarado pelo bloco catch
      if (error instanceof UnprocessableEntityException) {
        throw error;
      }

      // erros de timeout (simulados), rede ou outros problemas com o dataprev
      throw new BadGatewayException({ message: 'Dataprev indisponível' }); // erro 502 - bad gateway
    }
  }

  // simula a chamada ao serviço externo da Dataprev para consultar o score do funcionário
  async consultarScore(cpf: string): Promise<number> {
    const baseUrl =
      process.env.DATAPREV_BASE_URL ?? 'http://localhost:3001/dataprev';

    try {
      // timeout de 3 segundos para chamadas externas (dataprev e gateway)
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      // dataprev-slow
      const response = await fetch(`${baseUrl}/funcionario/${cpf}/score`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);

      // dataprev-down
      if (!response.ok) {
        throw new BadGatewayException({ message: 'Dataprev indisponível' });
      } // erro 502 - bad gateway

      // retorno do dataprev: { cpf: string, score: number }
      const data = await (response.json() as Promise<{
        cpf: string;
        score: number;
      }>);

      // retorna apenas o valor numérico do score
      return data.score;
    } catch {
      // erros de timeout (simulados), rede ou outros problemas com o dataprev
      throw new BadGatewayException({ message: 'Dataprev indisponível' }); // erro 502 - bad gateway
    }
  }
}
