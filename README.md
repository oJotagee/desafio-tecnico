# Vaquinha

Plataforma de vaquinhas online: qualquer pessoa cria uma campanha com meta, compartilha o link e recebe doações por **PIX**, processadas pelo gateway **Juntos Se Faz** em ambiente de testes (staging).

Projeto do desafio técnico de Desenvolvedor Full Stack Júnior.

## Objetivo

Mostrar uma integração de pagamento de ponta a ponta: o doador preenche o formulário, a API cria o pagamento no gateway, grava a doação no banco e o front acompanha o status até a confirmação. Quem criou a vaquinha vê o histórico das doações recebidas.

## Funcionalidades

- **Contas:** cadastro e login com e-mail e senha. Access token JWT de 15 min; refresh token em cookie `httpOnly`, trocado a cada uso e revogado se um token antigo for reutilizado.
- **Vaquinhas:** criação com título, história e meta. Página pública com barra de progresso (conta só doações aprovadas) e as últimas doações com recado.
- **Doação por PIX:** formulário validado no front e na API, valores rápidos (R$ 20/50/100) e código PIX copia e cola.
- **Status do pagamento:** a página da doação mostra o status e se atualiza sozinha a cada 3 s enquanto está pendente.
- **Simulação no sandbox:** como o PIX de staging não pode ser pago, botões pedem ao gateway para aprovar, recusar, expirar, cancelar ou estornar.
- **Histórico:** no painel, as doações recebidas nas suas vaquinhas, com filtro por status e paginação.
- **Webhook:** `POST /webhooks/juntosefaz` com assinatura HMAC, pronto para atualizações de status enviadas por fora.
- **Erros e feedback:** toasts, mensagens por campo, estados de carregando/vazio/erro, página 404 animada (lottie) e layout responsivo.
- **Documentação da API:** Scalar em `/docs`, gerada dos schemas zod.

## Tecnologias

| Parte            | Stack                                                                                                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo         | Bun workspaces, TypeScript, Biome (lint e formatação)                                                                                                                      |
| API (`api/`)     | Fastify 5, Zod (`fastify-type-provider-zod`), Drizzle ORM + PostgreSQL, `@fastify/jwt`, helmet, CORS, rate limit, Swagger + Scalar                                         |
| Web (`apps/web`) | Next.js 16 (app router, server actions), Auth.js (next-auth), TanStack Query, axios, react-hook-form + zod, shadcn/ui (Base UI) + lucide, Tailwind 4, sonner, lottie-react |
| Infra            | Docker e Docker Compose (Postgres, API e web)                                                                                                                              |
| Testes           | `bun test`: rotas da API com repositórios em memória e gateway falso; conversor de moeda do front                                                                          |

### Arquitetura

- **API em módulos por domínio** (`auth`, `users`, `campaigns`, `donations`). Cada módulo tem quatro camadas: `dto` (schemas zod de entrada e saída), `repository` (só SQL via Drizzle), `service` (regras de negócio) e `routes` (HTTP). As rotas não falam com o banco, e o service não conhece o Fastify. Assim dá para testar as rotas trocando só o repository por um em memória.
- **Preocupações transversais em plugins:** autenticação, segurança (helmet, CORS, rate limit), validação zod, documentação e um tratador de erros único que transforma `AppError` em status HTTP.
- **Front sem acesso direto à API pelo navegador:** páginas e server actions do Next chamam a API no servidor. Os tokens ficam no cookie criptografado do Auth.js, e o navegador nunca vê o token de acesso nem o do gateway.

## Gateway escolhido: Juntos Se Faz

Base `https://www.juntosefaz.com.br/gateway/api/v1`, autenticação `Authorization: Bearer <token de staging>`.

### Como a integração funciona

1. **Criar doação** (`POST /donations`): a API valida o corpo com zod, confere se a campanha existe e chama `POST /payments` no gateway com `amount` em reais, `currency: "BRL"`, `method: "pix"` e `reference` = id da doação. Só grava no banco se o gateway responder 201, junto com o `id` do pagamento e o `pix_code`.
2. **Consultar** (`GET /donations/:id`): lê do nosso banco. O sandbox é simulado e o `GET /payments/:id` dele não devolve o que foi criado, então o banco é a fonte da verdade do status.
3. **Mudar status** (`POST /donations/:id/simulate`): chama `POST /payments/:id/{approve|decline|cancel|expire|refund}` e grava o status devolvido. Só doações `pending` mudam; uma `approved` ainda pode virar `refunded`. O `UPDATE` é condicional ao status atual, então chamadas simultâneas não aplicam duas vezes.
4. **Webhook** (`POST /webhooks/juntosefaz`): a documentação do sandbox não define formato nem assinatura. A rota aceita `{ "id", "status" }` com `x-signature` = HMAC-SHA256 (hex) do corpo cru e segredo próprio. Eventos repetidos ou fora de ordem são ignorados.
5. **Erros do gateway:** token inválido, limite de requisições ou queda viram 503; valor recusado (422) vira 400; resposta fora do formato vira 502. Timeout de 10 s. O front traduz cada caso numa mensagem em português.

O código fica em [`api/src/modules/donations/juntosefaz.client.ts`](api/src/modules/donations/juntosefaz.client.ts). Detalhes das rotas em [`api/README.md`](api/README.md).

### Segurança

- O token do gateway e os segredos ficam só nos arquivos `.env` (ignorados pelo git). O front nunca vê o token: só o servidor do Next fala com a API, e só a API fala com o gateway.
- As variáveis de ambiente são validadas com zod na subida; a API não sobe com valor inválido.
- Senhas com bcrypt; mensagem igual para e-mail ou senha errados.
- Rate limit global e por rota (login, cadastro, criar doação), helmet, CORS restrito ao front.
- O e-mail do doador não aparece nas rotas públicas, só no histórico de quem criou a vaquinha.
- Valores em centavos (inteiros) do front ao banco, com `CHECK > 0` no Postgres.

## Rodando localmente

Pré-requisitos: [Bun](https://bun.sh) 1.4+ e Docker (com o Docker Desktop aberto, no Windows/macOS). Todos os comandos rodam na raiz do projeto.

1. Instale as dependências:

   ```bash
   bun install
   ```

2. Crie os arquivos de ambiente e preencha os segredos (veja [Variáveis de ambiente](#variáveis-de-ambiente)):

   ```bash
   cp api/.env.example api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

   No mínimo: `JWT_SECRET` e `JUNTOSEFAZ_TOKEN` no `api/.env`, e `AUTH_SECRET` no `apps/web/.env.local`.

3. Suba o banco (só o Postgres, em Docker, na porta 5434):

   ```bash
   bun run docker:dev:up
   ```

4. Crie as tabelas:

   ```bash
   bun run db:migrate
   ```

5. Rode a API e o front. Escolha uma das opções:

   **Opção A: tudo em um terminal.** Sobe os dois juntos, com o log de cada um prefixado:

   ```bash
   bun run dev
   ```

   **Opção B: dois terminais.** Útil para ver os logs separados ou reiniciar só um lado.

   ```bash
   # terminal 1: API (back)
   bun run dev:api
   ```

   ```bash
   # terminal 2: front
   bun run dev:web
   ```

6. Abra:
   - Front: http://localhost:3000
   - API: http://localhost:8080 e documentação em http://localhost:8080/docs

Para parar: `Ctrl+C` no(s) terminal(is) e depois `bun run docker:dev:down` para desligar o banco. Os dados ficam salvos no volume do Docker.

### Tudo em Docker

Com os dois arquivos `.env` preenchidos (passo 2), sobe Postgres, API e front. A API aplica as migrations sozinha ao iniciar.

```bash
docker compose --profile app up -d --build
```

### Testes e qualidade

```bash
bun run test:api    # testes da API
bun run test:web    # testes do front
bun run test        # os dois
bun run typecheck
bun run lint        # Biome; avisos também contam como erro
```

**Pre-commit:** o `bun install` ativa o hook em `.githooks/pre-commit` (via `prepare`). A cada commit, ele formata e passa o lint do Biome nos arquivos staged, e barra o commit se sobrar qualquer erro ou aviso.

**CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), em todo push na `main` e em pull requests, com jobs separados:

| Job    | O que roda                                             |
| ------ | ------------------------------------------------------ |
| lint   | `bun run lint` (avisos falham)                         |
| api    | typecheck e testes da API                              |
| web    | typecheck e testes do front                            |
| docker | build das imagens da API e do web, se os três passarem |

## Variáveis de ambiente

### API (`api/.env`)

| Variável                                                  | Obrigatória | Uso                                                                               |
| --------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `DATABASE_URL`                                            | sim         | Postgres (o do compose: `postgresql://vaquinha:vaquinha@localhost:5434/vaquinha`) |
| `JWT_SECRET`                                              | sim         | segredo do access token, 32+ caracteres (`openssl rand -hex 32`)                  |
| `JUNTOSEFAZ_TOKEN`                                        | para doar   | token de staging do gateway; sem ele, criar doação responde 503                   |
| `JUNTOSEFAZ_API_URL`                                      | não         | base do gateway (padrão: staging)                                                 |
| `JUNTOSEFAZ_WEBHOOK_SECRET`                               | não         | segredo HMAC do webhook, 32+ caracteres; sem ele o webhook dá 503                 |
| `CORS_ORIGIN`                                             | não         | origem do front (padrão `http://localhost:3000`)                                  |
| `JWT_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_IN_DAYS`, `PORT` | não         | validade dos tokens e porta (15m, 30 dias, 8080)                                  |

### Web (`apps/web/.env.local`)

| Variável          | Obrigatória | Uso                                                      |
| ----------------- | ----------- | -------------------------------------------------------- |
| `AUTH_SECRET`     | sim         | segredo da sessão do Auth.js (`openssl rand -base64 32`) |
| `API_URL`         | não         | URL da API (padrão `http://localhost:8080`)              |
| `AUTH_TRUST_HOST` | produção    | `true` fora da Vercel (o compose já define)              |

### Token de staging do gateway

1. Crie a conta em https://www.juntosefaz.com.br/gateway/conta?tab=cadastro.
2. Ative o acesso e copie o token de staging.
3. Cole em `JUNTOSEFAZ_TOKEN` no `api/.env`.

## Uso de inteligência artificial

**Ferramenta:** Claude Code (app desktop da Anthropic), com o modelo Claude Opus 5.5.

**Como trabalhei com ela:** eu definia o escopo e as regras de cada etapa (stack, ordem backend → front, o que não podia ir para o repositório), a IA propunha e implementava, e eu revisava o resultado rodando a aplicação antes de seguir. Nada foi commitado sem eu validar.

**Em quais etapas:**

| Etapa         | O que eu pedi                                                           | O que a IA fez                                                                                                                                   |
| ------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Planejamento  | Dividir o desafio em etapas, backend primeiro                           | Leu a documentação do gateway, testou o sandbox e escreveu o plano ([`PLANO.md`](PLANO.md)).                                                     |
| Backend       | API em módulos, com validação zod e documentação Scalar                 | Escreveu os módulos `auth`, `users`, `campaigns` e `donations`, o cliente do Juntos Se Faz, o webhook, o schema e a migration.                   |
| Frontend      | Next.js com TanStack Query, shadcn e uma 404 animada                    | Escreveu as páginas, os formulários, as server actions e os componentes.                                                                         |
| Ajustes de UX | Mostrar senha, skeletons fiéis às telas, breadcrumb, painel da vaquinha | Implementou os ajustes, criou a página de detalhes da vaquinha no painel (com filtro por vaquinha na API) e corrigiu a responsividade em 375 px. |
| Testes        | Cobrir as rotas e o fluxo de pagamento                                  | Escreveu os testes de rota com repositórios em memória e gateway falso, e os do conversor de moeda.                                              |
| Segurança     | Auditar o projeto                                                       | Rodou scanners (Gitleaks, Semgrep, OSV-Scanner, Checkov) e revisou as rotas sensíveis, registrando os achados em `.security-audit/`.             |
| Infra e docs  | Rodar tudo em Docker e documentar                                       | Dockerfiles, docker-compose e este README.                                                                                                       |

**Finalidade:** ganhar velocidade nas partes repetitivas (schemas, rotas, formulários, testes), entender o comportamento do sandbox, que é simulado e não guarda os pagamentos, e ter uma segunda opinião sobre segurança dentro do prazo.

**Decisões que vieram dessa investigação:** o banco ser a fonte da verdade do status, os botões de simulação no front, valores em centavos e o webhook com assinatura própria.

**Como o código foi validado:**

- 42 testes automatizados (`bun run test`), typecheck e lint sem erros.
- Teste manual no navegador contra o sandbox real, rodando local e em Docker: cadastro, login com senha errada e certa, criação de vaquinha, doação por PIX, aprovação e recusa pelo gateway, total da vaquinha, histórico com filtros, página 404 e layout em 375 px.
- Uma chamada direta ao gateway com token inválido para confirmar o formato de erro documentado (`401 {"error":"invalid_token"}`).

> **TODO:** descreva aqui, com as suas palavras, como você revisou o código gerado: o que leu linha a linha, o que alterou e o que conferiu por conta própria. O desafio pede essa parte, e só você pode escrevê-la.

## Link da aplicação

Ainda não hospedada.
