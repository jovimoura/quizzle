# Plano de tarefas — orquestração Opus → executores Haiku

Regras do projeto: [CLAUDE.md](../CLAUDE.md) (sempre vence este arquivo).
Executor: [.claude/agents/task-executor.md](../.claude/agents/task-executor.md) (`model: haiku`).

## Protocolo do orquestrador (Opus)

1. Escolha a próxima tarefa `todo` cujas dependências estão `done`. Tarefas da mesma **onda** sem arquivos em comum podem rodar em paralelo (no máximo 3 executores ao mesmo tempo).
2. Despache com `Agent({ subagent_type: "task-executor", description: "<ID> <título>", prompt: <prompt abaixo> })`.
   ```
   Execute a tarefa <ID> de docs/TASKS.md.
   Leia primeiro CLAUDE.md e depois a seção "<ID>" de docs/TASKS.md.
   Contexto extra do orquestrador: <decisões já tomadas, nomes exportados por tarefas anteriores, erros a evitar>.
   ```
3. Ao receber o relatório: leia o diff (`git diff`), confira cada critério de aceite, rode o comando de **Verificação**. Se falhar: reenvie ao mesmo executor (`SendMessage`) com o erro exato — máximo 2 tentativas, depois corrija você mesmo.
4. Commit (só o orquestrador): `git add <arquivos da tarefa>` + mensagem Conventional Commit em inglês. Marque `[x]` na tarefa.
5. Tarefas marcadas **(Opus)** são feitas pelo próprio orquestrador (exigem decisão, credencial ou revisão transversal).
6. Ao fim de cada onda: `npm run typecheck` em `api/` e `app/`; ao fim da Onda 4, QA manual do fluxo completo no navegador.

## Mapa de ondas

| Onda | Backend | Frontend | Notas |
|---|---|---|---|
| 0 | T00 (Opus) | | git + estrutura |
| 1 | B01 → (B02 → B03) ‖ (B04 → B05) | F01 | back e front em paralelo; B04/B05 não tocam o banco |
| 2 | B06 → B07 | F02 → F03 | |
| 3 | B08 → B09 | F04 → F05 → F06 → F07 | quiz público completo |
| 4 | B10 *(opcional)* | F08 → F09 → F10 *(opcional)* | admin |
| 5 | | | Q01 (Opus), D01, D02 *(opcional, Opus)* |

Ordem de prioridade se faltar tempo: tudo que não é *(opcional)* primeiro; B10/F10 por último.

---

## Onda 0

### [x] T00 — Repositório e estrutura (Opus)
- Pedir confirmação ao usuário antes de remover `app/.git` (contém só "initial commit") e fazer `git init` na raiz `quizzle/` (monorepo com `api/` e `app/`).
- Criar `.gitignore` raiz (`node_modules`, `.env`, `dist`, `coverage`, `.DS_Store`).
- Commit: `chore: bootstrap monorepo with project rules and task plan` (inclui CLAUDE.md, docs/, .claude/agents/, app/ atual).

---

## Backend (`api/`)

### [x] B01 — Scaffold da API
**Depende:** T00 · **Arquivos:** `api/package.json`, `api/tsconfig.json`, `api/.env.example`, `api/.gitignore`, `api/server.ts`, `api/app.ts`, `api/utils/env.ts`, `api/utils/http.ts`, `api/types/http.ts`, `api/routes/health.ts`, `api/vitest.config.ts`
- `package.json` `"type": "module"`, scripts: `dev` (`tsx watch server.ts`), `start` (`tsx server.ts`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `db:generate` (`drizzle-kit generate`), `db:migrate` (`tsx db/migrate.ts`), `db:seed` (`tsx db/seed.ts`), `db:studio`.
- Instalar deps da seção 3 do CLAUDE.md (backend). `tsconfig` igual ao csp-kanban: ES2022, `moduleResolution: bundler`, `strict`, `noUncheckedIndexedAccess`; `include` cobre `app.ts`, `server.ts`, `db`, `routes`, `schemas`, `types`, `utils`, `tests`, `drizzle.config.ts`.
- `utils/env.ts`: `export const envSchema = z.object({...})` com as vars da seção 7 (`PORT` com `z.coerce.number()`, `JWT_SECRET` min 32, `ADMIN_PASSWORD` min 8, `CORS_ORIGIN` default `http://localhost:5173`); `safeParse`, imprime erro formatado e lança se inválido; `export const env`.
- `types/http.ts`: `HttpResponse = { statusCode: number; body?: Record<string, unknown> }`.
- `utils/http.ts`: `ok`, `created`, `badRequest`, `unauthorized`, `notFound`, `conflict`, `tooManyRequests` (429).
- `app.ts`: `buildApp()` com logger (desligado em `test`), CORS (lista separada por vírgula), `setErrorHandler` global → 500 `{ error: 'Erro interno.' }` (e repassa 4xx do Fastify como `{ error }`), `setNotFoundHandler` → 404 `{ error: 'Rota não encontrada.' }`, registra `healthRoutes`.
- `server.ts`: só `buildApp().listen({ port: env.PORT, host: env.HOST })`.
- `routes/health.ts`: `GET /health` → `200 { status: 'ok' }`.

**Aceite:** `npm run dev` sobe; `GET /health` responde 200; env inválido derruba o processo com mensagem clara.
**Verificação:** `cd api && npm run typecheck`

### [x] B02 — Schema do banco e cliente Drizzle
**Depende:** B01 · **Arquivos:** `api/db/index.ts`, `api/db/schema.ts`, `api/db/migrate.ts`, `api/drizzle.config.ts`, `api/drizzle/*` (gerado)
- `schema.ts`: exatamente as tabelas, constraints, índices e o pgEnum `result_band` da seção 6 do CLAUDE.md, mais `relations()` (quiz→questions→options; lead→answers). Exportar tipos `AdminRow`, `QuizRow`, `QuestionRow`, `OptionRow`, `LeadRow`, `LeadAnswerRow` e `ResultBand`.
- `index.ts`: `Pool` de `@neondatabase/serverless` + `drizzle(pool, { schema })` de `drizzle-orm/neon-serverless`; `export { db }` e `export * from './schema'`.
- `migrate.ts`: igual ao csp-kanban (neon-http, `DATABASE_URL_UNPOOLED || DATABASE_URL`, pasta `drizzle`).
- Rodar `npm run db:generate` e manter o SQL gerado.

**Aceite:** SQL da migration contém as 6 tabelas, o enum, os uniques e o CHECK de weight.
**Verificação:** `cd api && npm run typecheck && ls drizzle`

### [x] B03 — Seed (quiz + admin)
**Depende:** B02 · **Arquivos:** `api/db/seed-data.ts`, `api/db/seed.ts`
- `seed-data.ts`: `export const quizSeed = { slug: 'enem-diagnostico', title, description, questions: [{ text, options: [{ text, weight }] }] }` — conteúdo **literal** da seção 8 do CLAUDE.md, posições pela ordem do array (1-based).
- `seed.ts`: idempotente conforme seção 6 (`--reset` apaga e recria perguntas do quiz); admin via `ADMIN_*` do `env` com `bcryptjs.hash(password, 10)` (upsert por e-mail). Logar o que foi criado/ignorado. `process.exit(0|1)`.
- Validar no próprio seed que a soma dos máximos é 100 (senão lança).

**Aceite:** rodar o seed 2× não duplica nada.
**Verificação:** `cd api && npm run typecheck` · (Opus, com `.env` do usuário) `npm run db:migrate && npm run db:seed && npm run db:seed`

### [x] B04 — Regras de pontuação e telefone + testes
**Depende:** B01 · **Arquivos:** `api/utils/scoring.ts`, `api/utils/phone.ts`, `api/tests/scoring.test.ts`, `api/tests/phone.test.ts`
- `scoring.ts`: `RESULT_BANDS` (tabela da seção 2.3, `as const`), `calculateScore({ chosenWeights: number[], maxWeightsPerQuestion: number[] }): number` (regra 2.2), `getBand(score): { key, label, message }`. Funções puras, sem import de `db`.
- `phone.ts`: `normalizePhone(input): string` (só dígitos), `isValidBrazilianPhone(digits): boolean` (regra 2.4), `formatPhone(digits)` → `(11) 91234-5678` / `(11) 3123-4567`.
- Testes: soma máxima → 100, mínima → 0 quando todos pesos 0, limites 30/31/55/56/80/81 de faixa, normalização com max ≠ 100, telefones válidos/inválidos (DDD 01, 9 dígitos, 11 dígitos sem 9, com máscara).

**Verificação:** `cd api && npm run typecheck && npm test`

### [x] B05 — Schemas Zod de request + testes
**Depende:** B04 · **Arquivos:** `api/schemas/lead.ts`, `api/schemas/auth.ts`, `api/schemas/admin.ts`, `api/tests/lead-schema.test.ts`
- `lead.ts`: `createLeadSchema` (regra 2.4: name, email, phone usando `utils/phone.ts` com `.transform` para dígitos; `answers` array 1..50 de `{ questionId: uuid, optionId: uuid }`, sem `questionId` repetido via `.superRefine`). Exportar `CreateLeadInput`.
- `auth.ts`: `signInSchema` `{ email, password min 1 }`.
- `admin.ts`: `listLeadsQuerySchema` (`search` opcional trim max 120, `band` enum opcional, `page` coerce int ≥1 default 1, `pageSize` coerce int 1..100 default 20), `leadIdParamsSchema` (`id` uuid), `exportLeadsQuerySchema` (search, band).
- Testes: nome curto, e-mail inválido, e-mail normalizado para lowercase, telefone com máscara aceito e normalizado, telefone sem DDD rejeitado, questionId duplicado rejeitado.

**Verificação:** `cd api && npm run typecheck && npm test`

### [x] B06 — `GET /quiz`
**Depende:** B03 · **Arquivos:** `api/routes/quiz.ts`, `api/utils/serializers.ts`, `api/types/quiz.ts`, `api/app.ts`
- Busca o quiz ativo (`is_active = true`, `slug = 'enem-diagnostico'`) com perguntas e opções ordenadas por `position` (`db.query.quizzes.findFirst({ with })`).
- `serializePublicQuiz` remove `weight`. Tipos de resposta em `types/quiz.ts`. 404 se não existir.
- Header `Cache-Control: public, max-age=60`.

**Aceite:** resposta no formato da seção 5; nenhum campo `weight` no JSON.
**Verificação:** `cd api && npm run typecheck` · `curl localhost:3333/quiz`

### [x] B07 — `POST /leads`
**Depende:** B05, B06 · **Arquivos:** `api/routes/leads.ts`, `api/utils/serializers.ts`, `api/app.ts`
- Registrar `@fastify/rate-limit` com `global: false`; nesta rota `config.rateLimit = { max: 5, timeWindow: '1 minute' }`, resposta 429 `{ error: 'Muitas tentativas. Aguarde um minuto.' }`.
- Fluxo: `safeParse` → 400 · carrega quiz ativo com opções (404) · confere que **todas** as perguntas foram respondidas exatamente uma vez e que cada opção pertence à pergunta (400 com mensagem clara) · `calculateScore` + `getBand` · **transação**: busca lead por `(quiz_id, email)`; se existe → update dados/score/band/`updated_at`, apaga e reinsere `lead_answers` (status 200); senão insere (201) · insere answers com snapshot.
- Resposta: `{ result }` exatamente como seção 5, answers ordenadas por posição.

**Aceite:** 201 primeiro envio, 200 reenvio mesmo e-mail, 400 resposta faltando, 400 option de outra pergunta, 429 no 6º envio no minuto.
**Verificação:** `cd api && npm run typecheck && npm test` + chamadas `curl` (Opus)

### [x] B08 — Autenticação admin
**Depende:** B05, B03 · **Arquivos:** `api/utils/jwt.ts`, `api/utils/auth-hook.ts`, `api/routes/auth.ts`, `api/utils/serializers.ts`, `api/app.ts`, `api/tests/auth.test.ts`
- `jwt.ts`: `signAccessToken(adminId)` (`expiresIn: '8h'`), `verifyAccessToken(token): string | null`.
- `auth-hook.ts`: `authenticate` preHandler (Bearer obrigatório → 401 `{ error: 'Não autenticado.' }`), seta `request.adminId` (module augmentation).
- `routes/auth.ts`: `POST /auth/signin` (compara com `bcryptjs.compare`; mesma mensagem 401 para e-mail inexistente e senha errada), `GET /auth/me` (preHandler, 401 se admin não existe mais).
- Teste com `buildApp().inject()`: `GET /auth/me` sem header → 401; com token inválido → 401. (Não depende do banco.)

**Verificação:** `cd api && npm run typecheck && npm test`

### [x] B09 — Admin: listagem e detalhe de leads
**Depende:** B07, B08 · **Arquivos:** `api/routes/admin-leads.ts`, `api/utils/serializers.ts`, `api/app.ts`
- Plugin `adminLeadsRoutes` registrado com `prefix: '/admin'` e `app.addHook('preHandler', authenticate)` no escopo do plugin.
- `GET /admin/leads`: filtros `search` (ILIKE nome OU e-mail, escapar `%`/`_`), `band`, paginação, `count(*)` com os mesmos filtros, `orderBy(desc(createdAt))`. Função `buildLeadFilters(query)` reutilizável (B10 usa).
- `GET /admin/leads/:id`: lead + answers ordenadas por `question_position` com `weight`. 400 id inválido, 404 inexistente.
- Datas em ISO 8601.

**Aceite:** sem token → 401 em ambas; formato da seção 5.
**Verificação:** `cd api && npm run typecheck && npm test` + `curl` com token (Opus)

### [ ] B10 — Admin: dashboard + export CSV *(opcional)*
**Depende:** B09 · **Arquivos:** `api/routes/admin-dashboard.ts`, `api/routes/admin-leads.ts`, `api/utils/csv.ts`, `api/tests/csv.test.ts`, `api/app.ts`
- `utils/csv.ts`: `toCsv(rows, columns)` com separador `;`, escape de aspas/quebras/`;`, BOM `﻿`, e neutralização de CSV injection (prefixar `'` em células que começam com `= + - @`).
- `GET /admin/leads/export.csv` (mesmos filtros de `buildLeadFilters`, sem paginação, telefone formatado, data `dd/MM/yyyy HH:mm` America/Sao_Paulo). **Registrar antes de `/admin/leads/:id`.**
- `GET /admin/dashboard`: total, contagem por faixa (as 4 sempre presentes), leads por dia nos últimos 30 dias (`date_trunc` em `America/Sao_Paulo`, preencher zeros).
- Teste do `toCsv` (escape e injection).

**Verificação:** `cd api && npm run typecheck && npm test`

---

## Frontend (`app/`)

### [x] F01 — Setup do frontend
**Depende:** T00 · **Arquivos:** `app/package.json`, `app/src/main.tsx`, `app/src/App.tsx` (remover), `app/src/assets/react.svg` (remover), `app/src/app/router.tsx`, `app/src/app/routes/*.tsx` (placeholders), `app/src/lib/env.ts`, `app/.env.example`, `app/vite.config.ts`, `app/src/components/ui/*`, `app/src/index.css`, `app/index.html`
- Instalar: `react-router`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `zod`, `sonner`, `motion`, `recharts`; dev: `vitest`.
- shadcn (`npx shadcn@latest add`): `card input label badge progress radio-group sheet table select skeleton sonner separator dropdown-menu`.
- `lib/env.ts` conforme CLAUDE.md 4.3. `.env.example` com `VITE_API_URL`.
- `router.tsx`: `createBrowserRouter` com todas as rotas da seção 4.4 apontando para placeholders (`<h1>Nome da página</h1>`), layout admin como rota pai com `<Outlet />`, `errorElement` amigável, 404.
- `main.tsx`: `ThemeProvider` existente + `QueryClientProvider` (`retry: 1`, `refetchOnWindowFocus: false`) + `RouterProvider` + `<Toaster richColors position="top-center" />`.
- `index.html`: `lang="pt-BR"`, título "Qual é a sua chance real de passar no ENEM?", meta description, `theme-color`.
- Script `test` (`vitest run`) e `typecheck`.

**Aceite:** `npm run dev` abre todas as rotas placeholder; `npm run build` passa.
**Verificação:** `cd app && npm run typecheck && npm run build && npm run lint`

### [x] F02 — Contracts + services
**Depende:** F01 · **Arquivos:** `app/src/contracts/{quiz,lead,auth,admin,common}.ts`, `app/src/services/{api-client,quiz.service,leads.service,auth.service,admin.service}.ts`, `app/src/lib/auth-storage.ts`, `app/src/lib/format.ts`, `app/src/contracts/lead.test.ts`
- `contracts/`: schemas Zod de TODAS as respostas da seção 5 do CLAUDE.md (+ tipos inferidos), `RESULT_BANDS` (key + label, sem mensagem) para o filtro, `leadFormSchema` (regras 2.4, mensagens PT-BR) e `signInFormSchema`.
- `api-client.ts`: conforme CLAUDE.md 4.3. Parse da resposta com o schema do contrato (`schema.parse`) — se o backend mudar o formato, falha explícita. Erro de rede → `ApiError(0, 'Não foi possível conectar. Verifique sua internet.')`. Exporta `setUnauthorizedHandler(fn)`.
- `auth-storage.ts`: `getToken/setToken/clearToken` (`localStorage`, chave `quizzle.admin.token`).
- `format.ts`: `formatPhone`, `maskPhoneInput` (máscara progressiva enquanto digita), `formatDateTime` (pt-BR, America/Sao_Paulo).
- Services: `getQuiz()`, `submitLead(input)`, `signIn(input)`, `getMe()`, `listLeads(params)`, `getLead(id)`, `getDashboard()`, `downloadLeadsCsv(params)` (fetch com Bearer → `Blob` → download).
- Teste do `leadFormSchema` (mesmos casos do B05).

**Verificação:** `cd app && npm run typecheck && npm test`

### [x] F03 — Hooks
**Depende:** F02 · **Arquivos:** `app/src/hooks/{query-keys,use-quiz,use-quiz-flow,use-submit-lead,use-auth,use-admin-leads,use-admin-lead,use-dashboard,use-debounced-value}.ts`
- `query-keys.ts`: `queryKeys.quiz`, `queryKeys.leads(params)`, `queryKeys.lead(id)`, `queryKeys.dashboard`, `queryKeys.me`.
- `use-quiz`: `useQuery` com `staleTime: 5 min`.
- `use-quiz-flow`: estado `{ answers: Record<questionId, optionId>, currentIndex }` persistido em `sessionStorage` (`quizzle.flow`); API: `select(questionId, optionId)`, `next()`, `back()`, `goTo(i)`, `isComplete(questions)`, `toAnswersPayload(questions)`, `reset()`; descarta respostas cujo id não existe mais no quiz carregado.
- `use-submit-lead`: `useMutation`; em sucesso salva `result` em `sessionStorage` (`quizzle.result`), limpa o flow. Exportar `useStoredResult()`.
- `use-auth`: `useMe` (enabled só com token), `useSignIn` (salva token), `logout()` (limpa token + `queryClient.clear()`).
- `use-admin-leads`: `useQuery` com `placeholderData: keepPreviousData`. `use-admin-lead(id)`: enabled só com id.
- `use-debounced-value(value, 300)`.

**Verificação:** `cd app && npm run typecheck`

### [x] F04 — Landing (`/`)
**Depende:** F03 · **Arquivos:** `app/src/app/routes/home.tsx`, `app/src/components/layout/public-shell.tsx`, `app/src/index.css`
- `public-shell`: container mobile-first (max-w-xl, padding seguro), fundo com gradiente sutil, header com marca "Quizzle".
- Home: título do quiz (vindo de `useQuiz`; skeleton enquanto carrega), subtítulo curto ("10 perguntas · 2 minutos · resultado na hora"), CTA "Começar" grande → `/quiz`. Se existir progresso salvo, CTA "Continuar de onde parei" + "Recomeçar". Prefetch do quiz.
- Entrada animada leve (Framer Motion), respeitando reduced motion.

**Verificação:** `cd app && npm run typecheck && npm run build`

### [ ] F05 — Fluxo de perguntas (`/quiz`)
**Depende:** F04 · **Arquivos:** `app/src/app/routes/quiz.tsx`, `app/src/components/quiz/{question-card,option-item,quiz-progress,quiz-nav}.tsx`
- "Pergunta X de 10" + barra de progresso animada.
- Alternativas como radiogroup acessível (teclado, foco visível, alvo ≥ 44px, estado selecionado claro). Ao escolher: marca e avança automaticamente após ~300ms (exceto se reduced motion → só marca).
- Botão "Voltar" (desabilitado na 1ª) e "Próxima" (desabilitado sem resposta). Na última: "Ver meu resultado" → `/quiz/contato`.
- Transição entre perguntas com `AnimatePresence` (slide horizontal conforme direção).
- Estados: loading (skeleton), erro (mensagem + "Tentar novamente"), quiz vazio.

**Aceite:** dá para ir e voltar mudando respostas; refresh mantém posição e respostas.
**Verificação:** `cd app && npm run typecheck && npm run build`

### [ ] F06 — Formulário de captura (`/quiz/contato`)
**Depende:** F05 · **Arquivos:** `app/src/app/routes/quiz-contact.tsx`, `app/src/components/quiz/lead-form.tsx`
- Guard: se `!isComplete` → `<Navigate to="/quiz" replace />`.
- RHF + `zodResolver(leadFormSchema)`, `mode: 'onTouched'`. Campos com `autoComplete` (`name`, `email`, `tel`), `inputMode` correto, máscara de telefone ao digitar, erros abaixo de cada campo.
- Texto curto de privacidade ("Usamos seus dados só para te enviar o diagnóstico...").
- Submit: botão com loading e desabilitado (evita duplo envio). Sucesso → `/resultado`. Erro 400 com `issues` → `setError` nos campos; 429 → toast específico; outros → toast genérico. Link "Voltar às perguntas".

**Verificação:** `cd app && npm run typecheck && npm run build`

### [ ] F07 — Resultado (`/resultado`)
**Depende:** F06 · **Arquivos:** `app/src/app/routes/result.tsx`, `app/src/components/quiz/{score-gauge,answers-summary}.tsx`
- Sem resultado salvo → `<Navigate to="/" replace />`.
- Pontuação com contador animado 0→score e medidor circular; badge da faixa com cor por faixa; mensagem.
- Resumo das respostas (pergunta + alternativa escolhida) em lista numerada.
- CTA "Refazer o quiz" (limpa resultado).

**Verificação:** `cd app && npm run typecheck && npm run build`

### [x] F08 — Login e guard do admin
**Depende:** F03 · **Arquivos:** `app/src/app/routes/admin/{login,layout}.tsx`, `app/src/components/admin/{admin-header,require-auth}.tsx`
- Login: RHF + `signInFormSchema`, erro 401 inline ("E-mail ou senha inválidos."), loading. Se já autenticado → `/admin`.
- `require-auth`: sem token → `/admin/login`; com token → `useMe` (loading em tela cheia; 401 → limpa e redireciona). Registrar `setUnauthorizedHandler` que navega para `/admin/login`.
- Layout: header com nome do admin, navegação (Dashboard, Leads), botão Sair; responsivo.

**Verificação:** `cd app && npm run typecheck && npm run build`

### [ ] F09 — Lista de leads + detalhe
**Depende:** F08, B09 (contrato) · **Arquivos:** `app/src/app/routes/admin/leads.tsx`, `app/src/components/admin/{leads-filters,leads-table,lead-card,lead-detail-sheet,band-badge,pagination}.tsx`
- Filtros sincronizados com a URL (`useSearchParams`): busca com debounce 300ms, select de faixa ("Todas" + 4), reset de página ao filtrar.
- Desktop (≥ md): tabela com nome, e-mail, telefone formatado, pontuação, faixa (badge), data/hora. Mobile: cards.
- Clique abre `Sheet` (drawer) controlado por `?lead=<id>`: dados do lead + todas as respostas (posição, pergunta, alternativa, peso).
- Estados: skeleton, vazio ("Nenhum lead encontrado" + limpar filtros), erro com retry. Paginação com total.

**Verificação:** `cd app && npm run typecheck && npm run build`

### [ ] F10 — Dashboard + export CSV *(opcional)*
**Depende:** F09, B10 · **Arquivos:** `app/src/app/routes/admin/dashboard.tsx`, `app/src/components/admin/{stat-card,band-distribution-chart,leads-per-day-chart,export-csv-button}.tsx`, `app/src/app/routes/admin/leads.tsx`
- Cards: total de leads, leads hoje, média de pontuação (se não houver no endpoint, omitir — não inventar campo).
- Recharts: barras por faixa (cores iguais ao `band-badge`) e linha/área de leads por dia (30 dias). `ResponsiveContainer`, tooltip em pt-BR.
- Botão "Exportar CSV" na lista de leads respeitando filtros atuais (loading + toast).
- Se B10 não foi feito: `/admin` redireciona para `/admin/leads` e esta tarefa é pulada.

**Verificação:** `cd app && npm run typecheck && npm run build`

---

## Fechamento

### [ ] Q01 — QA do fluxo completo (Opus)
- Subir api + app, rodar `db:migrate` + `db:seed`. No navegador (375px e desktop): landing → 10 perguntas (voltar e trocar) → form (testar erros) → resultado. Conferir no admin: login, busca, filtro, detalhe, CSV, dashboard, logout, acesso direto a `/admin/leads` sem token, `curl` em `/admin/leads` sem token → 401.
- Abrir tarefas de correção `FIX-xx` aqui embaixo se necessário.

### [ ] D01 — README raiz
**Depende:** Q01 · **Arquivos:** `README.md`
Seções: visão geral + prints/GIF (opcional) · stack · arquitetura (árvore de pastas resumida) · como rodar localmente (pré-requisitos, Neon, `.env`, migrate, seed, dev) · variáveis de ambiente (tabela) · credenciais do admin (as do `.env.example`) · endpoints da API · testes (`npm test`) · **decisões técnicas** (pontuação normalizada, snapshot das respostas, pesos não expostos, upsert por e-mail, rate limit, JWT em localStorage vs cookie httpOnly, SPA) · **o que faria com mais tempo** · URL do deploy (se houver). Em português.

### [ ] D02 — Deploy *(opcional, Opus, só com aprovação do usuário)*
API e app (ex.: Render/Railway para a API, Vercel para o app), `CORS_ORIGIN` e `VITE_API_URL` apontando um para o outro, rodar migrate + seed no banco de produção, URL no README.
