# Plano de desenvolvimento

Base: monorepo bun com `api/` + `apps/web`, Biome, TypeScript.
Gateway: **Juntos Se Faz** (sandbox) — `https://www.juntosefaz.com.br/gateway/api/v1`, `Authorization: Bearer <token>`.

> Ponto crítico: o sandbox é **simulado**. `GET /payments/:id` não devolve dados salvos e não há assinatura de webhook documentada.
> Por isso o **nosso banco é a fonte da verdade**; o gateway cria o pagamento (id + `pix_code`) e as mudanças de status
> são feitas pelas ações `POST /payments/:id/{approve|decline|cancel|refund|expire}` e gravadas localmente.

## Backend (api/)

| Etapa                     | Entrega                                                                                                                                                                                                        | Verificação                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| ✅ B1. Esqueleto          | monorepo bun, `biome.json`, `tsconfig.json`, `docker-compose.yml` (Postgres), `api/` com `config/env.ts` (zod), `plugins/` (zod, error-handler, security, swagger+Scalar), `shared/errors.ts`, módulo `health` | `bun dev:api` sobe, `/health` 200, `/docs` abre                  |
| ✅ B2. Banco              | `db/schema.ts` + `db/index.ts` (drizzle + `node-postgres`, já que o banco roda em Docker), `drizzle.config.ts`, primeira migration                                                                             | `db:migrate` roda no Postgres do Docker                          |
| ✅ B3. Auth (diferencial) | módulos `auth` + `users`: cadastro, login JWT, `plugins/auth.ts`                                                                                                                                               | testes de rota (`bun test`)                                      |
| ✅ B4. Cliente do gateway | `modules/donations/juntosefaz.client.ts` (fetch + timeout + tratamento de 401/422/429/503 → `AppError`)                                                                                                        | teste unitário com fetch mockado                                 |
| ✅ B5. Pagamentos         | módulos `campaigns` e `donations` (`dto`, `repository`, `service`, `routes`): campanhas, doação PIX, status, histórico, ações de sandbox                                                                       | testes de rota com repositório em memória (`tests/unit/support`) |
| ✅ B6. Webhook            | `POST /webhooks/juntosefaz` com segredo próprio (HMAC) — fica pronto para quando o gateway enviar eventos                                                                                                      | teste de assinatura válida/inválida                              |
| ✅ B7. Fechamento         | `.env.example`, rate limit, helmet/CORS, README da API                                                                                                                                                         | `bun test`, `bun typecheck`, `bun lint` verdes                   |

## Frontend (apps/web) — só começa com o backend fechado

| Etapa                     | Entrega                                                                                                       | Verificação                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| ✅ F1. Esqueleto          | Next.js (app router), Tailwind, shadcn + lucide, `lib/api.ts` (axios), `QueryClientProvider` (TanStack Query) | página inicial renderiza                   |
| ✅ F2. Auth               | telas entrar/cadastrar (zod + react-hook-form), proteção de rotas (`proxy.ts`)                                | login real contra a API                    |
| ✅ F3. Checkout           | formulário de pagamento (zod), mutation de criação, tela com status + `pix_code` copiável                     | pagamento criado aparece no banco          |
| ✅ F4. Status e histórico | página do pagamento com polling (`refetchInterval`) e badge de status; lista de transações                    | aprovar pelo sandbox muda o status na tela |
| ✅ F5. Erros e UX         | toasts, estados de loading/vazio/erro, `not-found` com `lottie-react`, responsivo                             | teste manual mobile/desktop                |

## Entrega

| Etapa | Entrega                                                                               |
| ----- | ------------------------------------------------------------------------------------- |
| E1    | `docker-compose` completo (Postgres + api + web), README final com seção de uso de IA |
| E2    | Deploy (opcional)                                                                     |
