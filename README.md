# API de Crédito Consignado

[![CI](https://github.com/DaviJat/api-credito-consignado/actions/workflows/ci.yml/badge.svg)](https://github.com/DaviJat/api-credito-consignado/actions/workflows/ci.yml)

**Português** | [English](README.en.md)

API REST que cadastra empresas e funcionários, calcula a margem consignável e processa pedidos de empréstimo. O Dataprev e o gateway de pagamento são representados por um simulador local, que também reproduz falhas desses serviços.

> Projeto desenvolvido originalmente como solução do desafio técnico da **Credifit**. O enunciado e os mocks fornecidos pela empresa não fazem parte deste repositório.

## Fluxo de um empréstimo

1. A empresa e o funcionário são cadastrados.
2. O funcionário autoriza a consulta dos seus dados, com validade de 24 horas.
3. A API verifica se a empresa está habilitada e consulta o score do funcionário.
4. O pedido passa pelas regras de score, margem e limite de empréstimos.
5. Se for aceito, o pagamento é enviado ao gateway e as parcelas são geradas.

| Status | Quando ocorre |
| --- | --- |
| `aprovado` | As regras foram atendidas e o pagamento foi aceito |
| `rejeitado` | Alguma regra não foi atendida ou o pagamento foi recusado |
| `erro_processamento` | O gateway falhou, mas o pedido foi salvo |

## Regras

- A margem é de 35% do salário, menos as parcelas dos empréstimos aprovados.
- O score mínimo varia de 400 a 800, conforme a faixa salarial.
- Cada funcionário pode ter até 3 empréstimos aprovados.
- O pagamento é feito em 1 a 4 parcelas, sem juros.
- As chamadas externas têm limite de 3 segundos. Se o Dataprev falhar, a API responde `502` e nenhum empréstimo é salvo.
- As senhas são salvas com bcrypt.

## Tecnologias

NestJS, TypeScript, TypeORM, PostgreSQL, Jest e Docker.

## Como executar

```bash
docker compose up --build
```

| Serviço | Endereço |
| --- | --- |
| API | `http://localhost:3000` |
| Simulador | `http://localhost:3001` |
| PostgreSQL | `localhost:5434` |

### Desenvolvimento

Inicie o banco e o simulador:

```bash
docker compose up -d db simulador
```

Crie o arquivo `api/.env`:

```env
DATABASE_URL=postgresql://consignado:consignado@localhost:5434/consignado
DATAPREV_BASE_URL=http://localhost:3001/dataprev
GATEWAY_BASE_URL=http://localhost:3001/gateway
PORT=3000
```

Depois, inicie a API:

```bash
cd api
npm install
npm run start:dev
```

As credenciais são exclusivas do ambiente local.

## Endpoints

| Método | Rota | O que faz |
| --- | --- | --- |
| `POST` | `/empresas` | Cadastra uma empresa |
| `POST` | `/funcionarios` | Cadastra um funcionário |
| `POST` | `/funcionarios/:id/autorizacao-consulta` | Autoriza a consulta de dados |
| `GET` | `/funcionarios/:id/margem` | Consulta a margem disponível |
| `POST` | `/emprestimos/simular` | Simula o parcelamento |
| `POST` | `/emprestimos` | Solicita um empréstimo |
| `GET` | `/emprestimos` | Lista os empréstimos, com filtros opcionais |
| `GET` | `/emprestimos/:id` | Detalha um empréstimo e suas parcelas |

A API não tem login. Adicione autenticação antes de usá-la fora do ambiente local.

## Simulador

As respostas dependem dos dados enviados:

- O último dígito do CPF define o score, de 300 (dígito 0) a 930 (dígito 9), de 70 em 70.
- CNPJs terminados em `99` são de empresas não habilitadas.

Para simular uma falha, altere o modo:

```bash
curl -X PUT http://localhost:3001/modo -d '{"modo": "pagamento-fora"}'
```

Os modos são `normal`, `dataprev-fora`, `dataprev-lento`, `pagamento-fora` e `pagamento-recusado`.

## Testes

```bash
cd api
npm test
```

A cada push, o GitHub Actions executa lint, build e testes, e verifica se a aplicação inicia com o Docker Compose.

## Estrutura

```text
.
├── api/src/modules/
│   ├── empresas/        # Cadastro de empresas
│   ├── funcionarios/    # Cadastro, autorização e margem
│   ├── emprestimos/     # Simulação, solicitação e parcelas
│   ├── dataprev/        # Consulta de empresa e score
│   └── gateway/         # Pagamento
├── simulador/           # Serviços externos simulados
└── docker-compose.yml
```
