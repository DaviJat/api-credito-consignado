import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { setTimeout as esperar } from 'node:timers/promises';

const PORTA = Number(process.env.PORT ?? 3001);

// Cada modo descreve como os serviços externos devem se comportar
const MODOS = {
  normal: {},
  'dataprev-fora': { dataprev: 'fora' },
  'dataprev-lento': { dataprev: 'lento' },
  'pagamento-fora': { pagamento: 'fora' },
  'pagamento-recusado': { pagamento: 'recusado' },
};
let modo = 'normal';

const lerJson = async (req) => {
  const partes = [];
  for await (const parte of req) partes.push(parte);
  return JSON.parse(Buffer.concat(partes).toString() || '{}');
};

// O último dígito do CPF define o score: de 0 (300) a 9 (930)
const calcularScore = (cpf) => 300 + Number(cpf.at(-1)) * 70;

async function dataprev(consulta) {
  const { dataprev: estado } = MODOS[modo];
  if (estado === 'fora') return [503, { erro: 'Dataprev fora do ar' }];
  if (estado === 'lento') await esperar(6000);
  return [200, consulta()];
}

const ROTAS = [
  // CNPJs terminados em 99 representam empresas não habilitadas
  ['GET', /^\/dataprev\/empresa\/(\d+)\/status$/, (_, cnpj) =>
    dataprev(() => ({ cnpj, habilitada: !cnpj.endsWith('99') }))],
  ['GET', /^\/dataprev\/funcionario\/(\d+)\/score$/, (_, cpf) =>
    dataprev(() => ({ cpf, score: calcularScore(cpf) }))],
  ['POST', /^\/gateway\/pagamento$/, () => {
    const { pagamento: estado } = MODOS[modo];
    if (estado === 'fora') return [503, { erro: 'Gateway fora do ar' }];
    if (estado === 'recusado') return [200, { status: 'recusado' }];
    return [200, { status: 'aprovado', id: randomUUID() }];
  }],
  ['GET', /^\/modo$/, () => [200, { modo, opcoes: Object.keys(MODOS) }]],
  ['PUT', /^\/modo$/, async (req) => {
    const { modo: novo } = await lerJson(req);
    if (!Object.hasOwn(MODOS, novo)) {
      return [400, { erro: 'Modo inválido', opcoes: Object.keys(MODOS) }];
    }
    modo = novo;
    return [200, { modo }];
  }],
];

createServer(async (req, res) => {
  let resposta = [404, { erro: 'Rota não encontrada' }];
  try {
    for (const [metodo, caminho, executar] of ROTAS) {
      const encontrado = caminho.exec(req.url);
      if (req.method === metodo && encontrado) {
        resposta = await executar(req, ...encontrado.slice(1));
        break;
      }
    }
  } catch {
    resposta = [400, { erro: 'Requisição inválida' }];
  }
  res.writeHead(resposta[0], { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(resposta[1]));
}).listen(PORTA, () => console.log(`Simulador na porta ${PORTA}`));
