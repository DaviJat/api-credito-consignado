import { Injectable, BadGatewayException } from '@nestjs/common';

@Injectable()
export class GatewayService {
  async processarPagamento(
    valor: number,
    funcionarioCpf: string,
  ): Promise<'aprovado' | 'recusado'> {
    const baseUrl =
      process.env.GATEWAY_BASE_URL ?? 'http://localhost:3001/gateway';

    try {
      // timeout de 3 segundos para chamadas externas
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      // gateway-slow
      const response = await fetch(`${baseUrl}/pagamento`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ valor, funcionarioCpf }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      // gateway-down
      if (!response.ok) {
        throw new BadGatewayException({ message: 'Gateway indisponível' }); // erro 502
      }

      const data = await (response.json() as Promise<{ status: string }>);

      // gateway-rejected
      if (data.status === 'recusado') {
        return 'recusado';
      }

      // healthy (aprovado)
      return 'aprovado';
    } catch {
      // erros de timeout (simulados), rede ou outros problemas com o gateway
      throw new BadGatewayException({ message: 'Gateway indisponível' }); // erro 502
    }
  }
}
