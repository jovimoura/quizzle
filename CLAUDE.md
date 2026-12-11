# Quizzle — Quiz de diagnóstico ENEM + Admin de leads

> **Este arquivo é a fonte da verdade do projeto.** Todo agente (orquestrador ou executor) lê este arquivo ANTES de qualquer ação.
> Se uma tarefa contradiz este arquivo, o arquivo vence — pare e reporte a contradição.
> Plano de execução: [docs/TASKS.md](docs/TASKS.md).

Projeto de teste técnico (vaga Fullstack). Avaliação: funcionamento do fluxo completo (25%), qualidade de código (25%), modelagem/API (20%), interface (15%), README (15%).
**Escopo menor bem feito > escopo completo mal resolvido.** Não invente features fora deste arquivo.

---

## 1. Escopo

### 1.1 Obrigatório (MUST)
1. **Quiz público**: tela inicial curta + botão começar → 10 perguntas, uma por vez, com "Pergunta X de 10" e barra de progresso → é possível voltar e trocar a resposta.
2. **Conteúdo vem do backend** (`GET /quiz`). Nenhuma pergunta/alternativa fixa no frontend.
3. **Formulário de captura** depois da última pergunta e ANTES do resultado: nome, e-mail, telefone (todos obrigatórios), validados no front E no back.
4. **Persistência** do lead + respostas + pontuação calculada.
5. **Pontuação calculada SOMENTE no backend.** O cliente envia apenas `questionId`/`optionId`. Pesos NUNCA são enviados ao cliente público.
6. **Resultado**: pontuação, faixa, mensagem e resumo (pergunta + alternativa escolhida).
7. **Admin** com login/senha (usuário criado via seed), rotas protegidas no backend (JWT) e no front (guard).
8. Admin: listagem (nome, e-mail, telefone, pontuação, faixa, data/hora), busca por nome/e-mail, filtro por faixa, detalhe (drawer) com todas as respostas.
9. Banco relacional real (Postgres no Neon) via Drizzle; migrations + seed (perguntas + admin).
10. API separada do frontend, REST, status HTTP coerentes, validação Zod no servidor.
11. README raiz: como rodar, envs, credenciais do admin, decisões técnicas, o que faria com mais tempo.
12. Testes automatizados: cálculo da pontuação e validação do lead (mínimo).

### 1.2 Opcional (SHOULD — somente depois de todo o MUST pronto)
- Dashboard admin: total de leads, distribuição por faixa, leads por dia (Recharts).
- Exportação CSV dos leads (respeitando busca/filtro).
- Mobile-first bem resolvido (maior parte do tráfego é celular).
- Anti-abuso: rate limit no `POST /leads` + deduplicação por e-mail.
- Visual caprichado e animações suaves (Framer Motion) no fluxo do quiz.
- Deploy público (só com aprovação do usuário).

### 1.3 Fora de escopo (NÃO fazer)
Cadastro de admins, múltiplos quizzes na UI, CMS de perguntas, recuperação de senha, i18n, SSR, dark mode extra, e-mail transacional, testes E2E, qualquer coisa não listada acima.

---

## 2. Regras de negócio

### 2.1 Quiz
- Título: **"Qual é a sua chance real de passar no ENEM?"**
- 10 perguntas, cada uma com 4–5 alternativas, ordenadas por `position`.
- O conteúdo está em `api/db/seed-data.ts` e deve ser **idêntico** ao anexo do desafio (seção 8 deste arquivo). Não reescrever textos.

### 2.2 Pontuação (`api/utils/scoring.ts`)
- `rawScore = soma dos weights das alternativas escolhidas`.
- `maxScore = soma do maior weight de cada pergunta do quiz` (hoje = 100).
- `score = Math.round((rawScore / maxScore) * 100)`, limitado a `[0, 100]`.
  - Com o conteúdo atual isso é idêntico à soma pura; a normalização garante 0–100 se o marketing mudar pesos.
- Todas as 10 perguntas DEVEM ser respondidas exatamente uma vez; cada `optionId` DEVE pertencer ao seu `questionId`. Senão → `400`.

### 2.3 Faixas (constante `RESULT_BANDS` em `api/utils/scoring.ts`)
| key (enum DB)       | Faixa             | Intervalo | Mensagem |
|---------------------|-------------------|-----------|----------|
| `ponto_de_partida`  | Ponto de partida  | 0–30      | Você está começando. Uma rotina estruturada faz a maior diferença agora. |
| `em_construcao`     | Em construção     | 31–55     | Você já tem base, mas falta consistência para chegar na nota de corte. |
| `bom_caminho`       | Bom caminho       | 56–80     | Sua preparação está sólida. O ganho agora vem de ajuste fino. |
| `reta_final`        | Reta final        | 81–100    | Você está muito bem posicionado. O foco é manter o ritmo e não perder pontos bobos. |

Limites são inclusivos. A faixa é calculada no backend e gravada no lead (`band`).

### 2.4 Lead — validação (mesmas regras no front e no back)
- `name`: trim, 3–120 caracteres, ao menos 2 letras.
- `email`: trim, lowercase, formato de e-mail válido, máx. 254.
- `phone`: remover tudo que não é dígito → 10 ou 11 dígitos; DDD (2 primeiros) entre 11 e 99 sem zero (`/^[1-9]{2}/`); se 11 dígitos, o 3º dígito é `9`. Persistir **somente dígitos**. Exibir formatado `(11) 91234-5678`.
- Mensagens de erro em **português**.

### 2.5 Snapshot e deduplicação
- `lead_answers` guarda **snapshot** (`questionText`, `optionText`, `weight`) além dos ids: se o marketing alterar o conteúdo, o histórico do lead não muda.
- Dedup por e-mail: `UNIQUE (quiz_id, email)`. Reenvio com o mesmo e-mail **atualiza** o lead existente (novas respostas, nova pontuação, `updated_at`) e responde `200`; criação responde `201`. Tudo em **uma transação**.
- Rate limit `POST /leads`: 5 req/min por IP → `429`.

### 2.6 Admin
- Um admin criado no seed a partir de `ADMIN_EMAIL` / `ADMIN_PASSWORD` (hash bcrypt). Sem tela de cadastro.
- Login retorna JWT (expira em 8h). Front guarda em `localStorage` (`quizzle.admin.token`); qualquer `401` limpa o token e redireciona para `/admin/login`.

---

## 3. Stack (fixa — não trocar, não adicionar libs fora desta lista sem aprovação do orquestrador)

### Backend (`api/`) — mesma stack do csp-kanban
Node 20+, TypeScript 5 (ESM, `strict`, `noUncheckedIndexedAccess`), **Fastify 5**, `@fastify/cors`, `@fastify/rate-limit`, **Drizzle ORM** + `drizzle-kit`, **Neon** (`@neondatabase/serverless`, driver `drizzle-orm/neon-serverless` com `Pool`; migrations via `neon-http`), **Zod 4**, `jsonwebtoken`, `bcryptjs` (puro JS — evita build nativo no Windows), `dotenv`, `tsx` (dev/run), **Vitest** (testes).

### Frontend (`app/`) — Vite SPA já scaffoldado
React 19, TypeScript, Vite, Tailwind CSS 4, **shadcn/ui** (estilo `base-rhea`, Base UI — adicionar componentes com `npx shadcn@latest add <comp>`), **React Router** (modo biblioteca/data: `createBrowserRouter`), **React Hook Form** + **Zod** (`@hookform/resolvers`), **TanStack React Query 5**, **Sonner** (toasts), **Framer Motion** (pacote `motion`, import `motion/react`), **Recharts**, `lucide-react`, Vitest.

---

## 4. Arquitetura e convenções

### 4.1 Estrutura de pastas
```
quizzle/
├── CLAUDE.md                 # este arquivo
├── README.md                 # entrega (tarefa D01)
├── docs/TASKS.md             # plano de tarefas
├── .claude/agents/task-executor.md
├── api/
│   ├── server.ts             # entrypoint (local e Vercel zero-config): importa fastify e chama listen
│   ├── drizzle.config.ts
│   ├── drizzle/              # migrations geradas (commitadas)
│   ├── db/
│   │   ├── index.ts          # cria Pool + drizzle({ schema }); exporta `db` e re-exporta schema
│   │   ├── schema.ts         # tabelas, enums, relations, tipos *Row
│   │   ├── migrate.ts        # aplica migrations (neon-http, DATABASE_URL_UNPOOLED || DATABASE_URL)
│   │   ├── seed.ts           # idempotente: quiz + perguntas + alternativas + admin
│   │   └── seed-data.ts      # conteúdo do quiz (cópia fiel do anexo)
│   ├── routes/               # um arquivo por recurso; cada um exporta `async function xRoutes(app)`
│   ├── schemas/              # schemas Zod de request (body/query/params)
│   ├── types/                # tipos TS compartilhados (HttpResponse, DTOs de resposta)
│   ├── utils/                # app.ts (buildApp: plugins e rotas), env.ts (envSchema), http.ts, jwt.ts, auth-hook.ts, scoring.ts, phone.ts, serializers.ts, csv.ts
│   └── tests/                # *.test.ts (Vitest)
└── app/
    └── src/
        ├── main.tsx          # providers: QueryClientProvider, RouterProvider, Toaster, ThemeProvider
        ├── app/
        │   ├── router.tsx    # createBrowserRouter
        │   └── routes/       # uma página por arquivo (+ subpasta admin/)
        ├── components/       # ui/ (shadcn), quiz/, admin/, layout/
        ├── contracts/        # schemas Zod + tipos inferidos dos payloads da API e forms
        ├── services/         # api-client.ts + chamadas HTTP por recurso (funções puras, sem React)
        ├── hooks/            # hooks React (TanStack Query + estado do fluxo do quiz)
        └── lib/              # env.ts (envSchema), utils.ts (cn), format.ts, auth-storage.ts
```
Não criar pastas fora dessa estrutura sem aprovação.

### 4.2 Regras do backend
- **Env**: `api/utils/env.ts` define `export const envSchema = z.object({...})` e `export const env = parse(process.env)` (falha ao subir se inválido). Nenhum `process.env` fora desse arquivo (exceções: `drizzle.config.ts`, `db/migrate.ts`).
- **Entrypoint (Vercel)**: a Vercel detecta o Fastify pelo primeiro arquivo `app.ts` → `index.ts` → `server.ts` na raiz de `api/`. Só `server.ts` pode existir na raiz (ele importa `fastify` e chama `listen`); `buildApp()` vive em `utils/app.ts`. `ADMIN_PASSWORD` é opcional na API (só o seed exige).
- **Imports ESM**: a Vercel compila cada `.ts` e roda com Node ESM puro, que exige extensão. Todo import relativo termina em `.js` (`'../utils/env.js'`, `'../db/index.js'`); o teste `api/tests/esm-imports.test.ts` falha se algum import relativo ficar sem extensão. Não troque o `tsconfig` para `NodeNext` (quebra os tipos do Drizzle no build da Vercel).
- **Respostas HTTP** com helpers de `utils/http.ts` (`ok`, `created`, `badRequest`, `unauthorized`, `notFound`, `conflict`, `tooManyRequests`) no padrão do csp-kanban:
  ```ts
  const response = badRequest({ error: 'Dados inválidos.', issues: error.issues });
  return reply.status(response.statusCode).send(response.body);
  ```
- **Validação**: `schema.safeParse(request.body | query | params)` com schemas de `schemas/`. Falhou → `400 { error, issues }`.
- **Erros**: corpo sempre `{ error: string, issues?: ZodIssue[] }`. Mensagens em PT-BR. Um `setErrorHandler` global devolve `500 { error: 'Erro interno.' }` sem vazar stack.
- **Auth**: `utils/auth-hook.ts` exporta `authenticate` (preHandler). Toda rota `/admin/*` usa `preHandler: authenticate`. Rotas admin registradas num plugin com `app.addHook('preHandler', authenticate)`.
- **Serialização**: rows do Drizzle nunca saem direto; passam por `utils/serializers.ts`. `passwordHash` nunca sai. `weight` só sai em rotas admin.
- **Regra de negócio pura** (score, faixa, telefone, CSV) em `utils/` sem acesso a banco → testável.
- Nomes de colunas `snake_case` no banco, `camelCase` no TS. IDs `uuid` `defaultRandom()`. Timestamps `created_at`/`updated_at` `withTimezone`.
- Comentários e identificadores em inglês; textos para usuário em português.

### 4.3 Regras do frontend
- **Env**: `app/src/lib/env.ts` define `envSchema = z.object({ VITE_API_URL: z.string().url() })` e `export const env = envSchema.parse(import.meta.env)`. Nenhum `import.meta.env` fora desse arquivo.
- **Camadas**: `routes` (página) → `hooks` (React Query/estado) → `services` (fetch) → `api-client`. Página NUNCA chama `fetch` direto. `services` não importam React.
- **contracts/**: todo payload que entra/sai da API tem schema Zod + `type X = z.infer<typeof xSchema>`. Os schemas de form (lead, login) vivem aqui e são usados pelo RHF via `zodResolver`.
- **api-client**: `apiFetch<T>(path, { method, body, query, auth })`; lança `ApiError { status, message, issues }`; injeta `Authorization: Bearer` quando `auth: true`; em `401` de rota autenticada limpa o token e dispara redirect para `/admin/login`.
- **Query keys** centralizadas em `hooks/query-keys.ts`.
- **Feedback obrigatório** em toda tela com dados: loading (skeleton), erro (mensagem + botão "Tentar novamente"), vazio. Mutations: botão em loading/disabled (evita duplo envio) + toast Sonner em sucesso/erro.
- **Mobile-first**: projetar para 375px primeiro; alvos de toque ≥ 44px; tabelas do admin viram cards em telas pequenas.
- **Animações** (Framer Motion) apenas: transição entre perguntas, barra de progresso, revelação do resultado. Respeitar `useReducedMotion`.
- **Acessibilidade**: alternativas como `radiogroup` navegável por teclado, labels em todos inputs, foco visível.
- Estado do quiz (respostas + índice atual) em `sessionStorage` via hook `useQuizFlow` para sobreviver a refresh. Resultado do envio também em `sessionStorage` para a rota `/resultado`.

### 4.4 Rotas do frontend
| Rota | Página | Observação |
|---|---|---|
| `/` | Landing | título, subtítulo, "Começar" |
| `/quiz` | Perguntas 1..10 | progresso, voltar, avançar |
| `/quiz/contato` | Formulário de captura | redireciona para `/quiz` se faltar resposta |
| `/resultado` | Resultado | redireciona para `/` se não houver resultado |
| `/admin/login` | Login | redireciona para `/admin` se já logado |
| `/admin` | Dashboard (opcional) — senão redireciona para `/admin/leads` | protegida |
| `/admin/leads` | Lista + drawer de detalhe (`?lead=<id>`) | protegida; filtros na URL (`?search=&band=&page=`) |
| `*` | 404 | |

---

## 5. Contrato da API (fonte da verdade para back e front)

Base: `VITE_API_URL` (ex.: `http://localhost:3333`). JSON em tudo (exceto CSV). Erro: `{ error: string, issues?: [...] }`.

### Público
**`GET /health`** → `200 { status: 'ok' }`

**`GET /quiz`** → `200`
```json
{ "quiz": { "id": "uuid", "title": "string", "description": "string|null",
  "questions": [ { "id": "uuid", "position": 1, "text": "string",
    "options": [ { "id": "uuid", "position": 1, "text": "string" } ] } ] } }
```
`404` se não houver quiz ativo. **Sem `weight`.**

**`POST /leads`** (rate limit 5/min/IP)
```json
{ "name": "string", "email": "string", "phone": "string",
  "answers": [ { "questionId": "uuid", "optionId": "uuid" } ] }
```
→ `201` (novo) ou `200` (atualizado por e-mail repetido):
```json
{ "result": { "leadId": "uuid", "score": 72, "band": "bom_caminho",
  "bandLabel": "Bom caminho", "message": "string",
  "answers": [ { "questionId": "uuid", "question": "string", "option": "string" } ] } }
```
`400` validação / respostas incompletas / opção não pertence à pergunta · `404` quiz inativo · `429` rate limit.

### Auth
**`POST /auth/signin`** `{ email, password }` → `200 { accessToken, admin: { id, name, email } }` · `400` · `401 { error: 'E-mail ou senha inválidos.' }`
**`GET /auth/me`** (Bearer) → `200 { admin }` · `401`

### Admin (todas exigem `Authorization: Bearer <token>`; sem/inválido → `401`)
**`GET /admin/leads?search=&band=&page=1&pageSize=20`**
→ `200 { leads: [ { id, name, email, phone, score, band, bandLabel, createdAt } ], pagination: { page, pageSize, total, totalPages } }`
- `search`: ILIKE em nome OU e-mail. `band`: um dos 4 keys. `pageSize` máx. 100. Ordenação `created_at desc`.

**`GET /admin/leads/:id`** → `200 { lead: { ...item da lista, updatedAt, answers: [ { position, question, option, weight } ] } }` · `400` id inválido · `404`

**`GET /admin/leads/export.csv?search=&band=`** → `200 text/csv; charset=utf-8` (BOM UTF-8, separador `;`, `Content-Disposition: attachment; filename="leads.csv"`). Colunas: nome, email, telefone, pontuacao, faixa, criado_em. *(opcional)*

**`GET /admin/dashboard`** → `200 { total, byBand: [ { band, bandLabel, count } ], byDay: [ { date: 'YYYY-MM-DD', count } ] }` (últimos 30 dias, dias sem lead com `count: 0`). *(opcional)*

---

## 6. Modelo de dados (`api/db/schema.ts`)

- **`admins`**: `id`, `name`, `email` (unique), `password_hash`, `created_at`.
- **`quizzes`**: `id`, `slug` (unique, `'enem-diagnostico'`), `title`, `description` (nullable), `is_active` (bool), `created_at`, `updated_at`.
- **`questions`**: `id`, `quiz_id` → quizzes (cascade), `position` (int), `text`, `created_at`. `UNIQUE(quiz_id, position)`.
- **`options`**: `id`, `question_id` → questions (cascade), `position` (int), `text`, `weight` (int, `CHECK 0..12`). `UNIQUE(question_id, position)`.
- **`leads`**: `id`, `quiz_id` → quizzes, `name`, `email`, `phone` (só dígitos), `score` (int 0..100), `band` (pgEnum `result_band`), `created_at`, `updated_at`. `UNIQUE(quiz_id, email)`; índices em `created_at`, `band`.
- **`lead_answers`**: `id`, `lead_id` → leads (cascade), `question_id` → questions (set null), `option_id` → options (set null), `question_position`, `question_text`, `option_text`, `weight`. `UNIQUE(lead_id, question_id)`.

Seed (`db/seed.ts`) é **idempotente**: upsert do quiz por `slug`, recria perguntas/alternativas apenas se o quiz não tiver perguntas (ou com flag `--reset`), upsert do admin por e-mail.

---

## 7. Variáveis de ambiente

`api/.env.example`
```
NODE_ENV=development
PORT=3333
HOST=0.0.0.0
DATABASE_URL=            # Neon pooled
DATABASE_URL_UNPOOLED=   # Neon direct (migrations)
JWT_SECRET=              # mín. 32 chars
CORS_ORIGIN=http://localhost:5173
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@quizzle.dev
ADMIN_PASSWORD=          # mín. 8 chars
```
`app/.env.example`
```
VITE_API_URL=http://localhost:3333
```
Nunca commitar `.env`. Nunca colocar segredo real em arquivo versionado.

---

## 8. Conteúdo do quiz (copiar exatamente para `api/db/seed-data.ts`)

1. **Em que etapa dos estudos você está?** — Estou no 1º ou 2º ano do ensino médio (2) · Estou no 3º ano (5) · Já terminei o ensino médio e estudo por conta (7) · Já terminei e faço cursinho (10)
2. **Quantas horas por semana você estuda além da escola/cursinho?** — Menos de 2 horas (0) · De 3 a 6 horas (4) · De 7 a 14 horas (7) · 15 horas ou mais (10)
3. **Quantos simulados completos você já fez?** — Nenhum (0) · 1 ou 2 (3) · De 3 a 5 (7) · Mais de 5 (10)
4. **Como está sua preparação para a redação?** — Nunca escrevi uma redação no modelo ENEM (0) · Escrevi algumas, mas sem correção (3) · Escrevo e recebo correção de vez em quando (7) · Escrevo semanalmente com correção (10)
5. **Você tem um plano de estudos definido?** — Não, estudo conforme dá (0) · Tenho uma ideia geral do que preciso estudar (3) · Tenho um plano, mas sigo parcialmente (7) · Tenho um plano e sigo à risca (10)
6. **Qual é a sua maior dificuldade hoje?** — Não consigo me organizar nem manter constância (2) · Matemática e Ciências da Natureza (5) · Redação (5) · Linguagens e Ciências Humanas (7) · Não tenho dificuldade específica, quero melhorar no geral (10)
7. **Qual foi sua média aproximada nos últimos simulados?** — Não sei / nunca fiz (0) · Abaixo de 500 (3) · Entre 500 e 650 (6) · Entre 650 e 750 (8) · Acima de 750 (10)
8. **Quão claro está seu objetivo de curso e universidade?** — Ainda não sei o que quero cursar (2) · Tenho duas ou três opções em mente (5) · Sei o curso, mas não sei a nota de corte (7) · Sei o curso, a universidade e a nota de corte que preciso (10)
9. **Com que frequência você revisa o conteúdo que já estudou?** — Não reviso, só avanço para matéria nova (0) · Reviso só na véspera das provas (3) · Reviso de vez em quando, sem método definido (7) · Tenho uma rotina de revisão programada (10)
10. **Você pretende investir em um cursinho ou mentoria neste ano?** — Não pretendo investir (2) · Talvez, mas ainda não pesquisei nada (5) · Estou pesquisando opções agora (8) · Já decidi que vou, só falta escolher onde (10)

Soma dos máximos = 100.

---

## 9. Processo de trabalho (orquestração)

- **Orquestrador (Opus)**: lê `docs/TASKS.md`, despacha UMA tarefa por subagente `task-executor` (Haiku), revisa o diff contra este arquivo, roda a verificação da tarefa, corrige ou reenvia, e **faz o commit**: exatamente **um commit por tarefa concluída**, mensagem **sempre em inglês**, descritiva e com o ID da tarefa (ex.: `feat(api): B08 admin authentication done`). Monorepo único (`api/` + `app/`) na branch `main`, push para `origin` após cada commit. Atualiza o status em `docs/TASKS.md` no mesmo commit da tarefa.
- **Executor (Haiku)**: executa só a tarefa recebida, só nos arquivos listados nela, roda a verificação, **não faz commit**, não instala libs fora da seção 3, e reporta no formato definido em `.claude/agents/task-executor.md`. Na dúvida, para e pergunta — não improvisa.
- Antes de marcar qualquer tarefa como concluída: `npm run typecheck` (e `npm test` quando houver testes) passando no pacote afetado.
- Comandos:
  - API: `cd api && npm run dev | typecheck | test | db:generate | db:migrate | db:seed`
  - App: `cd app && npm run dev | typecheck | build | test | lint`
