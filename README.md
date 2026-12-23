# Payroll Loan API

[![CI](https://github.com/DaviJat/api-credito-consignado/actions/workflows/ci.yml/badge.svg)](https://github.com/DaviJat/api-credito-consignado/actions/workflows/ci.yml)

**English** | [Português](README.pt-BR.md)

REST API that registers companies and employees, calculates how much of a salary can be committed to a loan, and processes loan requests. In Brazil, payroll loans (*crédito consignado*) are repaid through automatic deductions from the employee's salary.

The credit score service (Dataprev) and the payment gateway are represented by a local simulator, which can also reproduce failures.

> Originally built as a solution to a technical challenge from **Credifit**. The company's challenge description and mocks are not included in this repository.

## How a loan works

1. The company and the employee are registered.
2. The employee authorizes access to their data for 24 hours.
3. The API checks that the company is eligible and gets the employee's credit score.
4. The request is checked against the score, margin and loan limit rules.
5. If accepted, the payment is sent to the gateway and the installments are created.

| Status | When it happens |
| --- | --- |
| `aprovado` (approved) | The rules were met and the payment was accepted |
| `rejeitado` (rejected) | A rule was not met or the payment was declined |
| `erro_processamento` (processing error) | The gateway failed, but the request was saved |

## Business rules

- The available margin is 35% of the salary, minus the installments of approved loans.
- The minimum score ranges from 400 to 800, depending on the salary bracket.
- Each employee can have up to 3 approved loans.
- Loans are repaid in 1 to 4 interest-free installments.
- External calls time out after 3 seconds. If Dataprev fails, the API returns `502` and no loan is saved.
- Passwords are hashed with bcrypt.

## Tech stack

NestJS, TypeScript, TypeORM, PostgreSQL, Jest, Docker and GitHub Actions.

## Getting started

```bash
docker compose up --build
```

| Service | Address |
| --- | --- |
| API | `http://localhost:3000` |
| Simulator | `http://localhost:3001` |
| PostgreSQL | `localhost:5434` |

### Development

Start the database and the simulator:

```bash
docker compose up -d db simulador
```

Create the `api/.env` file:

```env
DATABASE_URL=postgresql://consignado:consignado@localhost:5434/consignado
DATAPREV_BASE_URL=http://localhost:3001/dataprev
GATEWAY_BASE_URL=http://localhost:3001/gateway
PORT=3000
```

Then start the API:

```bash
cd api
npm install
npm run start:dev
```

These credentials are for local use only.

## Endpoints

Routes and code use the Portuguese terms from the business domain.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/empresas` | Register a company |
| `POST` | `/funcionarios` | Register an employee |
| `POST` | `/funcionarios/:id/autorizacao-consulta` | Authorize access to the employee's data |
| `GET` | `/funcionarios/:id/margem` | Get the available margin |
| `POST` | `/emprestimos/simular` | Simulate the installments |
| `POST` | `/emprestimos` | Request a loan |
| `GET` | `/emprestimos` | List loans, with optional filters |
| `GET` | `/emprestimos/:id` | Get a loan and its installments |

The API has no login. Add authentication before using it outside a local environment.

## Simulator

Responses depend on the data sent:

- The last digit of the CPF (Brazilian taxpayer ID) sets the score, from 300 (digit 0) to 930 (digit 9), in steps of 70.
- CNPJs (company IDs) ending in `99` belong to companies that are not eligible.

To simulate a failure, change the mode:

```bash
curl -X PUT http://localhost:3001/modo -d '{"modo": "pagamento-fora"}'
```

| Mode | Behavior |
| --- | --- |
| `normal` | Everything works |
| `dataprev-fora` | Dataprev is down |
| `dataprev-lento` | Dataprev is slow |
| `pagamento-fora` | The payment gateway is down |
| `pagamento-recusado` | The payment is declined |

## Tests

```bash
cd api
npm test
```

On every push, GitHub Actions runs lint, build and tests, and checks that the application starts with Docker Compose.

## Project structure

```text
.
├── api/src/modules/
│   ├── empresas/        # Companies
│   ├── funcionarios/    # Employees, authorization and margin
│   ├── emprestimos/     # Loan simulation, requests and installments
│   ├── dataprev/        # Company status and credit score
│   └── gateway/         # Payments
├── simulador/           # Simulated external services
└── docker-compose.yml
```
