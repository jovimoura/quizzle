# Quizzle — Quiz de diagnóstico ENEM

Quiz público de 10 perguntas que estima a "chance real" de aprovação no ENEM a partir da rotina de estudos do candidato. Ao final, o usuário informa nome, e-mail e telefone, recebe pontuação, faixa e mensagem personalizada, e os dados ficam disponíveis para a equipe comercial em um painel administrativo de leads.

Projeto de teste técnico fullstack, em monorepo com API REST separada do frontend.

## Funcionalidades

**Quiz público**
- Landing com título e CTA; quiz com uma pergunta por vez, "Pergunta X de 10" e barra de progresso.
- Possibilidade de voltar e trocar respostas; o progresso sobrevive a refresh.
- Conteúdo (perguntas e alternativas) vem do backend via `GET /quiz`. O frontend não tem perguntas fixas.
- Formulário de captura (nome, e-mail, telefone) validado no front e no back, com mensagens em português.
- Resultado com pontuação de 0 a 100, faixa, mensagem e resumo das respostas.

**Admin**
- Login com e-mail e senha; rotas protegidas por JWT no backend e por guard no frontend.
- Listagem de leads (nome, e-mail, telefone, pontuação, faixa, data/hora), busca por nome ou e-mail, filtro por faixa e paginação.
- Detalhe do lead em drawer, com todas as respostas e pesos.

**Opcionais entregues**
- Dashboard: total de leads, distribuição por faixa e leads por dia (últimos 30 dias).
- Exportação CSV respeitando busca e filtro.
- Rate limit no envio de leads e no login, e deduplicação por e-mail.
- Layout mobile-first (cards no lugar da tabela em telas pequenas) e animações com Framer Motion, com suporte a `prefers-reduced-motion`.

## Stack

| Camada | Tecnologias |
|---|---|
| API (`api/`) | Node 20+, TypeScript 5 (ESM, strict), Fastify 5, `@fastify/cors`, `@fastify/rate-limit`, Drizzle ORM + drizzle-kit, Neon (`@neondatabase/serverless`), Zod 4, jsonwebtoken, bcryptjs, dotenv, tsx, Vitest |
| App (`app/`) | React 19, TypeScript, Vite 8, Tailwind CSS 4, shadcn/ui (Base UI), React Router 7 (`createBrowserRouter`), React Hook Form + Zod, TanStack React Query 5, Sonner, Framer Motion (`motion`), Recharts, lucide-react, Vitest |
| Banco | PostgreSQL no Neon, migrations versionadas com Drizzle |

## Arquitetura

```
quizzle/
├── CLAUDE.md                  # regras de negócio, stack e contrato da API (fonte da verdade)
├── docs/TASKS.md              # plano de tarefas do projeto
├── api/
│   ├── server.ts              # entrypoint (local e Vercel): importa fastify e chama listen
│   ├── drizzle.config.ts      # configuração do drizzle-kit
│   ├── drizzle/               # migrations SQL geradas
│   ├── db/
│   │   ├── index.ts           # Pool do Neon + instância do Drizzle
│   │   ├── schema.ts          # tabelas, enum, constraints, relations e tipos *Row
│   │   ├── queries.ts         # consultas reutilizáveis (quiz ativo, filtros de leads)
│   │   ├── migrate.ts         # aplica as migrations
│   │   ├── seed.ts            # quiz, perguntas, alternativas e admin (idempotente)
│   │   └── seed-data.ts       # conteúdo do quiz
│   ├── routes/                # um arquivo por recurso (quiz, leads, auth, admin-*)
│   ├── schemas/               # schemas Zod das requisições (body, query, params)
│   ├── types/                 # tipos compartilhados (HttpResponse, DTOs públicos)
│   ├── utils/                 # app (buildApp), env, http, jwt, auth-hook, scoring, phone, serializers, csv
│   └── tests/                 # testes Vitest
└── app/
    └── src/
        ├── main.tsx           # providers: React Query, router, toaster
        ├── app/
        │   ├── router.tsx     # rotas da aplicação
        │   └── routes/        # páginas (uma por arquivo; admin/ para o painel)
        ├── components/        # ui/ (shadcn), quiz/, admin/, layout/
        ├── contracts/         # schemas Zod dos payloads da API e dos formulários
        ├── services/          # api-client.ts e chamadas HTTP por recurso (sem React)
        ├── hooks/             # React Query e estado do fluxo do quiz
        └── lib/               # env, auth-storage, format, utils
```

**Fluxo de camadas no frontend:** a página (`app/routes`) usa hooks (`hooks/`), que chamam os services (`services/`), que usam o `api-client`. Os dados que entram e saem da API passam pelos schemas de `contracts/`. Página nunca chama `fetch` diretamente.

**Fluxo de camadas no backend:** a rota (`routes/`) valida a entrada com os schemas de `schemas/`, aplica as regras puras de `utils/` (pontuação, faixa, telefone, CSV) e acessa o banco pela camada `db/`. A serialização (`utils/serializers.ts`) garante que linhas do banco nunca saem direto na resposta.

## Como rodar localmente

### Pré-requisitos

- Node.js 20 ou superior, e npm.
- Uma conta gratuita no [Neon](https://neon.tech).

### 1. Criar o banco no Neon

1. Crie um projeto no Neon.
2. Copie duas connection strings do painel:
   - **pooled** (host com `-pooler`), usada pela aplicação: `DATABASE_URL`.
   - **direct** (sem pooler), usada pelas migrations: `DATABASE_URL_UNPOOLED`.

### 2. API

```bash
cd api
npm install
cp .env.example .env     # Windows: copy .env.example .env
# preencha DATABASE_URL, DATABASE_URL_UNPOOLED, JWT_SECRET e ADMIN_PASSWORD no api/.env
npm run db:migrate
npm run db:seed
npm run dev
```

A API sobe em **http://localhost:3333**. Verifique com `GET http://localhost:3333/health`.

O `db:seed` é idempotente: rodá-lo de novo não duplica perguntas nem o admin. Para recriar as perguntas a partir de `seed-data.ts`, use `npm run db:seed:reset`.

### 3. App

```bash
cd app
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev
```

O app abre em **http://localhost:5173**. A API precisa estar rodando, e `CORS_ORIGIN` da API deve incluir `http://localhost:5173`.

## Variáveis de ambiente

Os arquivos `api/.env` e `app/.env` não são versionados. Use os `.env.example` como base.

### API (`api/.env`)

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `NODE_ENV` | Não | `development` | `development`, `test` ou `production`. |
| `PORT` | Não | `3333` | Porta HTTP da API. |
| `HOST` | Não | `0.0.0.0` | Interface de escuta. |
| `DATABASE_URL` | Sim | — | Connection string **pooled** do Neon, usada pela aplicação. |
| `DATABASE_URL_UNPOOLED` | Recomendada | — | Connection string **direct** do Neon, usada pelas migrations. Se vazia, o migrate usa `DATABASE_URL`. |
| `JWT_SECRET` | Sim | — | Segredo para assinar o JWT do admin. Mínimo de 32 caracteres. |
| `CORS_ORIGIN` | Não | `http://localhost:5173` | Origens permitidas, separadas por vírgula. |
| `ADMIN_NAME` | Não | `Admin` | Nome do admin criado pelo seed. |
| `ADMIN_EMAIL` | Não | `admin@quizzle.dev` | E-mail do admin criado pelo seed. |
| `ADMIN_PASSWORD` | Sim | — | Senha do admin criada pelo seed. Mínimo de 8 caracteres. |

A API valida todas as variáveis ao iniciar (`api/utils/env.ts`) e não sobe se alguma for inválida.

### App (`app/.env`)

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `VITE_API_URL` | Sim | — | URL base da API, ex.: `http://localhost:3333`. Validada em `app/src/lib/env.ts`. |

## Acesso ao admin

- URL: **http://localhost:5173/admin/login**
- E-mail: **admin@quizzle.dev** (valor padrão de `ADMIN_EMAIL`).
- Senha: a que você definir em `ADMIN_PASSWORD` no `api/.env` antes de rodar o seed (por exemplo, `admin12345` em desenvolvimento).

O admin é criado apenas pelo seed. Não há tela de cadastro, recuperação de senha nem gestão de múltiplos admins.

## API

Base: `VITE_API_URL` (ex.: `http://localhost:3333`). Todas as respostas são JSON, exceto o CSV. Erros seguem o formato `{ error: string, issues?: [...] }`.

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/health` | Não | Status do serviço (`{ status: 'ok' }`). |
| GET | `/quiz` | Não | Quiz ativo com perguntas e alternativas ordenadas. Não inclui pesos. `404` se não houver quiz ativo. |
| POST | `/leads` | Não | Envia nome, e-mail, telefone e respostas (`questionId`/`optionId`). Calcula a pontuação no servidor. `201` para lead novo, `200` para reenvio com o mesmo e-mail (atualiza o lead). Rate limit: 5 req/min por IP (`429`). |
| POST | `/auth/signin` | Não | Login do admin. Retorna `accessToken` (JWT, 8h) e dados do admin. Rate limit: 10 req/min por IP (`429`). |
| GET | `/auth/me` | Bearer | Dados do admin autenticado. |
| GET | `/admin/leads` | Bearer | Lista paginada. Filtros: `search` (nome ou e-mail), `band`, `page`, `pageSize` (máx. 100). |
| GET | `/admin/leads/export.csv` | Bearer | Exporta leads em CSV (`;`, UTF-8 com BOM), respeitando `search` e `band`. |
| GET | `/admin/leads/:id` | Bearer | Detalhe do lead com todas as respostas, incluindo pesos. |
| GET | `/admin/dashboard` | Bearer | Total de leads, contagem por faixa e leads por dia (últimos 30 dias). |

Rotas com Bearer exigem `Authorization: Bearer <token>`. Sem token ou com token inválido, respondem `401`.

## Modelo de dados

Seis tabelas, descritas em `api/db/schema.ts` e na migration em `api/drizzle/`:

- **`admins`**: administradores (`password_hash` em bcrypt; e-mail único).
- **`quizzes`**: quizzes (slug único; flag `is_active`).
- **`questions`**: perguntas, com `position` única por quiz.
- **`options`**: alternativas, com `position` única por pergunta, `weight` entre 0 e 12 (CHECK).
- **`leads`**: contato, `score` (0 a 100), `band` (enum `result_band`) e timestamps. Único por `(quiz_id, email)`, com índices em `created_at` e `band`.
- **`lead_answers`**: respostas de cada lead. Único por `(lead_id, question_id)`.

`lead_answers` guarda um **snapshot** (`question_text`, `option_text`, `weight`, `question_position`) além dos ids. Assim, se o conteúdo do quiz mudar depois, o histórico de cada lead continua refletindo o que a pessoa de fato respondeu. Os ids apontam para `questions` e `options` com `ON DELETE SET NULL`, então apagar uma pergunta não apaga o histórico.

## Testes

```bash
cd api && npm test
cd app && npm test
```

**API** (Vitest, `api/tests/`):
- `scoring.test.ts`: soma máxima dá 100, zeros dão 0, normalização quando o máximo não é 100, arredondamento, limites das faixas (30/31, 55/56, 80/81) e clamp de valores fora de 0..100.
- `phone.test.ts`: remoção de não dígitos, validação de DDD e do 9 inicial em celulares, formatação `(11) 91234-5678` e `(11) 3123-4567`.
- `lead-schema.test.ts`: validação de nome, e-mail (normalizado), telefone (com máscara, sem DDD, sem 9), `questionId` repetido, query de listagem e de exportação.
- `csv.test.ts`: BOM, separador `;`, escape de aspas e quebras de linha, e neutralização de CSV injection.
- `auth.test.ts`, `admin-leads.test.ts`, `leads-route.test.ts`: respostas `401` nas rotas protegidas, `400` em corpo inválido e `429` a partir do sexto envio de lead no mesmo minuto.

**App** (Vitest, `app/src/contracts/lead.test.ts`): regras do formulário de lead (nome, e-mail, telefone e DDD).

Os testes não exigem banco de dados.

## Decisões técnicas

- **Pontuação só no backend.** O cliente envia apenas `questionId` e `optionId`. A API resolve os pesos no banco, valida que todas as perguntas foram respondidas uma vez e que cada alternativa pertence à sua pergunta.
- **Pontuação normalizada.** `score = round(soma / soma_dos_máximos * 100)`, limitado a 0..100. Com o conteúdo atual é igual à soma pura, mas continua correto se o marketing mudar os pesos.
- **Pesos nunca expostos ao público.** `GET /quiz` e a resposta de `POST /leads` não trazem `weight`. Ele só aparece nas rotas admin, por meio de serializers explícitos.
- **Snapshot das respostas.** Explicado na seção de modelo de dados.
- **Upsert por e-mail atômico.** O envio usa `INSERT ... ON CONFLICT (quiz_id, email) DO UPDATE` dentro de uma transação, que também recria as respostas. Duas requisições simultâneas com o mesmo e-mail não violam o UNIQUE nem geram duplicidade.
- **Rate limit.** `@fastify/rate-limit` com `global: false`, aplicado só em `POST /leads` (5/min) e `POST /auth/signin` (10/min), por IP.
- **Validação em dois lados.** Zod no backend para cada requisição. No frontend, os mesmos critérios em `contracts/`, usados pelo React Hook Form. Os schemas de `contracts/` também validam as respostas da API, então um contrato quebrado falha explicitamente em vez de gerar tela inconsistente.
- **JWT em `localStorage`.** Escolha pela simplicidade: a API é separada, com origem diferente, e o token vai no header `Authorization`. O trade-off é que um XSS conseguiria ler o token. Um cookie `httpOnly` (com `SameSite` e CSRF tratados) mitigaria isso, mas exigiria mais configuração entre domínios. Qualquer `401` limpa o token e redireciona para o login.
- **SPA com React Router em modo biblioteca.** `createBrowserRouter` com rotas declarativas e guard no layout admin. Como a API é separada, não há SSR nem necessidade de framework full-stack.
- **Estado do quiz em `sessionStorage`.** Respostas e índice atual ficam em `quizzle.flow`, e o resultado em `quizzle.result`. Assim o refresh não perde o progresso, e os dados somem ao fechar a aba.
- **`envSchema` nos dois pacotes.** Variáveis são validadas na inicialização, com mensagem clara. Só `api/utils/env.ts` e `app/src/lib/env.ts` leem `process.env` e `import.meta.env`.
- **Monorepo sem ferramenta de workspace.** `api/` e `app/` têm cada um seu `package.json` e `node_modules`, sem npm workspaces nem Turborepo, para manter a estrutura simples.
- **Processo de desenvolvimento.** O projeto foi construído com orquestração de agentes: um agente principal lê o `CLAUDE.md` como fonte da verdade e distribui tarefas pequenas (`docs/TASKS.md`), cada uma com arquivos e critérios de aceite definidos. Cada tarefa concluída virou um commit próprio, o que facilita a revisão do histórico.

## O que faria com mais tempo

- **Testes de integração com banco efêmero.** Rodar `POST /leads` e as rotas admin contra Postgres em Docker ou em um branch do Neon, cobrindo o upsert, a transação e os filtros SQL reais.
- **Testes E2E** com Playwright cobrindo o fluxo completo (landing, perguntas, voltar e trocar resposta, formulário com erros, resultado, login admin e CSV).
- **Autenticação mais robusta.** Cookie `httpOnly` com refresh token e rotação, além de revogação de sessão no logout.
- **CMS simples** para o marketing editar perguntas, alternativas, pesos e faixas sem depender de seed. Hoje o conteúdo muda só via `seed-data.ts` com `--reset`.
- **Analytics de abandono por pergunta,** para entender onde o usuário desiste do quiz.
- **CI** com typecheck, lint e testes em cada pull request.
- **Code splitting do bundle admin,** já que Recharts e o painel só são necessários depois do login.
- **Consentimento LGPD explícito** no formulário, com registro da base legal e opção de exclusão dos dados.
- **Observabilidade:** métricas de latência e erros da API e alertas para falhas de banco.

## Deploy

Publicado na Vercel, com dois projetos a partir do mesmo repositório:

| Projeto | URL | Root Directory |
|---|---|---|
| App (quiz + admin) | https://quizzleapp.vercel.app | `app` |
| API | https://quizzle-api.vercel.app | `api` |

- **Admin:** https://quizzleapp.vercel.app/admin/login (credenciais do seed, ver "Acesso ao admin").
- **API:** a Vercel detecta o Fastify sem configuração e usa `api/server.ts` como entrypoint. Por isso `buildApp()` fica em `utils/app.ts` e nenhum `app.ts`/`index.ts` existe na raiz de `api/`. A função roda com Node ESM puro, então todo import relativo usa extensão `.js` (há um teste que garante isso).
- **App:** SPA estático; `app/vercel.json` reescreve todas as rotas para `index.html`, para que links diretos como `/quiz` e `/admin/leads` funcionem.
- **Variáveis na Vercel:**
  - API: `DATABASE_URL`, `JWT_SECRET` (secret) e `CORS_ORIGIN=https://quizzleapp.vercel.app`. `ADMIN_PASSWORD` não é necessária em runtime, só no seed.
  - App: `VITE_API_URL=https://quizzle-api.vercel.app` como **Config** (não Secret): variáveis `VITE_` vão para o bundle do navegador e são fixadas no build, então mudar o valor exige redeploy.
- **Banco:** migrations e seed são aplicados manualmente (`npm run db:migrate && npm run db:seed` em `api/`, com o `.env` apontando para o Neon de produção).
