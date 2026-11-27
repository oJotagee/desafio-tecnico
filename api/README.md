# Vaquinha API

API REST das vaquinhas: cadastro e login, campanhas, doações via PIX pelo gateway **Juntos Se Faz** (staging), histórico de doações e webhook.

Fastify 5, Zod (`fastify-type-provider-zod`), Drizzle ORM sobre Postgres (`node-postgres`, banco no Docker) e Swagger com Scalar. Cada domínio é um módulo com `dto`, `repository`, `service` e `routes`.

## Rodando

Na raiz do monorepo, depois do `bun install`:

```bash
bun run docker:dev:up
```

```bash
cp api/.env.example api/.env
```

```bash
bun run db:migrate
```

```bash
bun run dev:api
```

A API sobe em http://localhost:8080 e a documentação interativa (Scalar) fica em http://localhost:8080/docs.

## Variáveis de ambiente

Validadas em [`src/config/env.ts`](src/config/env.ts); a API não sobe com valor inválido. Use `process.env` só nesse arquivo.

| Variável                        | Obrigatória | Uso                                                                 |
| ------------------------------- | ----------- | ------------------------------------------------------------------- |
| `DATABASE_URL`                  | sim         | conexão Postgres (o do `docker-compose.yml` usa a porta 5434)       |
| `JWT_SECRET`                    | sim         | segredo do access token, mínimo de 32 caracteres                    |
| `JUNTOSEFAZ_TOKEN`              | não         | token de staging do gateway; sem ele, criar doação responde 503     |
| `JUNTOSEFAZ_API_URL`            | não         | base do gateway (padrão: staging)                                   |
| `JUNTOSEFAZ_WEBHOOK_SECRET`     | não         | segredo HMAC do webhook (32+ caracteres); sem ele, o webhook dá 503 |
| `JWT_EXPIRES_IN`                | não (15m)   | validade do access token                                            |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | não (30)    | validade do refresh token                                           |
| `CORS_ORIGIN`                   | não         | origens do front, separadas por vírgula                             |
| `PORT`                          | não (8080)  | porta HTTP                                                          |

As credenciais ficam só no `.env` (ignorado pelo git) e só o cliente do gateway lê o token.

## Integração com o Juntos Se Faz

Base `https://www.juntosefaz.com.br/gateway/api/v1`, autenticação `Authorization: Bearer <token>`. Código em [`src/modules/donations/juntosefaz.client.ts`](src/modules/donations/juntosefaz.client.ts).

1. `POST /donations` valida o corpo, confere a campanha e chama `POST /payments` com `amount` em reais, `method: "pix"` e `reference` = id da doação. Só grava no banco se o gateway responder 201, junto com o `id` do pagamento e o `pix_code`.
2. O ambiente de staging é **simulado**: o `pix_code` não pode ser pago e `GET /payments/:id` não devolve o que foi criado. Por isso o nosso banco guarda o status.
3. Para simular o pagador, `POST /donations/:id/simulate` chama `POST /payments/:id/{approve|decline|cancel|expire|refund}` e grava o status que o gateway devolve.
4. Só doações `pending` mudam de status; uma `approved` ainda pode virar `refunded`. A atualização é condicional ao status atual, então duas chamadas ao mesmo tempo não aplicam duas vezes.
5. Erros do gateway viram respostas claras: token inválido, limite de requisições ou queda → 503; valor recusado (422) → 400; resposta fora do formato → 502. Timeout de 10 s.

### Webhook

A documentação do sandbox não define formato nem assinatura de webhook. `POST /webhooks/juntosefaz` aceita `{ "id": "<id do pagamento>", "status": "approved" }` com o cabeçalho `x-signature` = HMAC-SHA256 em hex do corpo cru, usando `JUNTOSEFAZ_WEBHOOK_SECRET`. Eventos repetidos ou fora de ordem são ignorados (`applied: false`).

## Rotas

Valores em centavos (`R$ 50,00` = `5000`).

| Método    | Caminho                   | Faz                                                                 |
| --------- | ------------------------- | ------------------------------------------------------------------- |
| GET       | `/health`                 | responde `{ "status": "ok" }`                                       |
| POST      | `/auth/register`          | cria a conta e já inicia a sessão (5 por minuto)                    |
| POST      | `/auth/login`             | login (5 por minuto)                                                |
| POST      | `/auth/refresh`           | troca o refresh token (cookie) por um access token novo             |
| POST      | `/auth/logout`            | revoga a sessão                                                     |
| GET       | `/users/me`               | usuário logado                                                      |
| GET, POST | `/campaigns`              | lista as campanhas (com total arrecadado) e cria uma (logado)       |
| GET       | `/campaigns/mine`         | campanhas do usuário logado                                         |
| GET       | `/campaigns/:slug`        | campanha com as últimas doações aprovadas                           |
| POST      | `/donations`              | inicia uma doação PIX no gateway (10 por minuto)                    |
| GET       | `/donations/:id`          | status da doação                                                    |
| POST      | `/donations/:id/simulate` | ação do sandbox: `approve`, `decline`, `cancel`, `expire`, `refund` |
| GET       | `/donations`              | histórico das doações recebidas nas campanhas do usuário, `status`  |
| POST      | `/webhooks/juntosefaz`    | atualização de status assinada                                      |

Erros de validação respondem 400 com `{ message, issues: [{ field, message }] }`; os demais, `{ message }`.

## Testes

```bash
bun run test
```

Os testes de rota usam repositórios em memória ([`tests/unit/support`](tests/unit/support)) e um gateway falso que responde como a documentação, sem rede nem banco.
