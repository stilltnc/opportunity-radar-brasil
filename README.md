# Opportunity Radar Brasil

> Agente autônomo de descoberta e ranking de oportunidades SaaS para o mercado brasileiro.

---

## Visão do Produto

Fundadores brasileiros perdem semanas — ou meses — tentando decidir o que construir. Pesquisam fóruns, leem posts no Reddit, assitem lives de startups e ainda assim chegam a uma conclusão subjetiva. O **Opportunity Radar Brasil** resolve isso com uma abordagem sistemática: coleta sinais de dor de múltiplas fontes, extrai padrões, pontua cada oportunidade com uma fórmula transparente e entrega um ranking pronto para ação.

O resultado é um painel que responde a uma pergunta simples: **"O que eu devo construir agora para o mercado brasileiro?"**

---

## O Problema

| Situação atual | Com o Opportunity Radar |
|---|---|
| Founder analisa manualmente Reddit, Product Hunt, grupos no WhatsApp | Sistema agrega sinais automaticamente de 10+ fontes |
| Decisão subjetiva com viés de confirmação | Score calculado com 10 dimensões objetivas e pesos configuráveis |
| Sem contexto de mercado brasileiro | Brazil Fit Score com 9 sub-dimensões específicas do Brasil |
| Sem plano de ação | Dossier completo com MVP em 7 e 30 dias, canal inicial e pricing |
| Sem visão competitiva | Concorrentes mapeados com fraquezas identificadas |

---

## Funcionalidades

### Dashboard
- KPIs em tempo real: total de oportunidades, distribuição por recomendação (build now / monitor / discard), score médio e total de sinais
- Gráfico de distribuição por categoria
- Top oportunidades rankeadas por score

### Lista de Oportunidades
- Filtros por categoria, status e score mínimo
- Busca por título, dor ou ICP
- Cards com score visual, categoria e recomendação
- Alternância entre visualização em cards e em tabela

### Dossier da Oportunidade
- Breakdown detalhado do score por dimensão (gráfico de barras)
- Brazil Fit Score com radar das 9 sub-dimensões
- Evidências de sinais coletados com fonte, autor e upvotes
- Concorrentes mapeados com fraquezas e participação de mercado
- Plano de MVP em 7 dias e 30 dias
- Canal de aquisição inicial, pricing sugerido e risco principal

### Configuração de Pesos
- Sliders para ajustar o peso de cada uma das 10 dimensões
- Indicador visual da soma total dos pesos
- Botão "Recalcular" para aplicar novos pesos a todas as oportunidades
- Botão "Restaurar Padrão"

### Gerenciamento de Conectores
- Lista de todos os 10 conectores com status (ativo / inativo / erro)
- Toggle para ativar/desativar cada conector
- Contagem de sinais coletados por fonte
- Data da última coleta

### Outros
- Modo escuro/claro com persistência
- Design responsivo (mobile, tablet, desktop)
- Rotas SPA com navegação lateral

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Estilo | Tailwind CSS v3, shadcn/ui (Radix UI) |
| Gráficos | Recharts |
| Roteamento | Wouter |
| Estado/Cache | TanStack Query (React Query) |
| Backend | Express 5, TypeScript, tsx |
| Banco de dados | SQLite (better-sqlite3) |
| ORM | Drizzle ORM |
| Validação | Zod + drizzle-zod |
| Runtime | Node.js 20+ |

---

## Arquitetura em Resumo

```
┌─────────────────────────────────────────┐
│              Browser (React)            │
│  Dashboard │ Oportunidades │ Dossier    │
│  Conectores │ Configurações             │
└──────────────┬──────────────────────────┘
               │ HTTP (fetch / TanStack Query)
               ▼
┌─────────────────────────────────────────┐
│           Express API (porta 5000)      │
│  /api/opportunities  /api/stats         │
│  /api/score-weights  /api/sources       │
│  /api/recalculate-scores                │
└──────────────┬──────────────────────────┘
               │ Drizzle ORM
               ▼
┌─────────────────────────────────────────┐
│           SQLite (data.db)              │
│  opportunities │ evidences              │
│  competitors   │ score_weights          │
│  sources       │ raw_signals            │
└─────────────────────────────────────────┘
```

Para detalhes completos, veja [docs/architecture.md](docs/architecture.md).

---

## Dados

- **17 oportunidades** realistas pré-carregadas, distribuídas em 8 categorias
- **15+ snippets de evidência** com fonte, autor e upvotes simulados
- **9+ concorrentes** mapeados com fraquezas e pricing
- Dados gerados no seed (`server/seed.ts`) — não há scraping em tempo real na V1

---

## Scoring

Cada oportunidade é pontuada com uma soma ponderada de 10 dimensões (escala 1–10):

```
Score = Σ (valor_dimensão × peso)
```

O **Brazil Fit Score** é uma média simples de 9 sub-dimensões específicas do mercado brasileiro (PIX, WhatsApp, regulatório, comportamento PME etc.).

Limiares de recomendação automática:
- `≥ 7.0` → **build_now** (construa agora)
- `≥ 4.5` → **monitor** (acompanhe)
- `< 4.5` → **discard** (descarte)

### Recomendação vs Decisão Manual

O sistema separa claramente dois conceitos:

| Campo | Quem define | Pode mudar |
|---|---|---|
| `recommendation` | Scoring engine (automático) | Só via recálculo de pesos/dimensões |
| `userDecision` | Usuário (manual) | Via UI ou API a qualquer momento |

O **status efetivo** de cada oportunidade é `userDecision ?? recommendation`. Isso significa que a decisão manual tem precedência, mas quando ausente, o sistema segue a recomendação automática. O recálculo de scores nunca toca `userDecision`.

Para fórmula completa, pesos e rationale, veja [docs/scoring.md](docs/scoring.md).

---

## Instalação

Pré-requisitos: **Node.js 20+** e **npm**.

```bash
# 1. Instale as dependências
npm install

# 2. Crie o banco de dados (aplica o schema via Drizzle)
npx drizzle-kit push

# 3. Inicie o servidor de desenvolvimento
npm run dev
```

A aplicação estará disponível em **http://localhost:5000**.

O seed é executado automaticamente na primeira inicialização. Não é necessário nenhum arquivo `.env` na V1.

---

## Como Executar

```bash
# Desenvolvimento (com hot reload)
npm run dev

# Build de produção
npm run build

# Produção (após build)
npm start

# Verificação de tipos TypeScript
npm run check

# Reaplicar schema no banco
npm run db:push
```

---

## Variáveis de Ambiente

A V1 **não requer nenhuma variável de ambiente**. Todos os dados são gerados localmente via seed.

Para integrações reais (V2+), copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Veja [.env.example](.env.example) para a lista completa de variáveis.

---

## Como Adicionar um Novo Conector

Cada conector implementa a interface `ISignalCollector`:

```typescript
interface ISignalCollector {
  collect(): Promise<RawSignal[]>;
}

interface RawSignal {
  sourceId: number;
  sourceUrl?: string;
  title?: string;
  content: string;
  author?: string;
  createdAt: string;
  metadata?: string; // JSON
}
```

Passos:
1. Crie `server/collectors/meu-conector.ts`
2. Implemente `collect()` retornando `RawSignal[]`
3. Registre a fonte na tabela `sources` (via seed ou API)
4. Chame `collect()` no pipeline de ingestão

Para detalhes e exemplos, veja [docs/connectors.md](docs/connectors.md).

---

## Como Recalibrar o Score

**Via interface:** Acesse a página **Configurações** → ajuste os sliders de peso → clique em **Recalcular Scores**.

**Via API:**
```bash
# Atualiza o peso de uma dimensão
PATCH /api/score-weights/:dimension
{ "weight": 0.20 }

# Recalcula todos os scores com os pesos atuais
POST /api/recalculate-scores
```

---

## Testes

```bash
# Unit tests — scoring engine (41 testes)
npm test

# Integration tests — API, seed, stats (163 testes)
# Requer servidor rodando: npm run dev
npm run test:api

# Todos os testes
npm run test:all
```

Os testes cobrem:

**Unit (scoring.test.ts — 41 testes):**
- Cálculo do score total com pesos padrão
- Brazil Fit Score (média das 9 sub-dimensões)
- Recomendação por threshold (build_now / monitor / discard)
- Recalibração com pesos customizados
- `getEffectiveStatus` (recommendation vs userDecision)
- Integridade numérica

**Integration (api.test.ts — 163 testes):**
- Seed gera 17 oportunidades, 10 fontes, 10 pesos válidos
- Stats retornam contagens corretas (effective vs auto)
- CRUD completo com filtros
- Decisão manual: set, verificar imutabilidade do score, limpar
- Recálculo preserva userDecision
- Coerência recommendation ↔ score para cada oportunidade

---

## O Que É Real vs Simulado

| Componente | Status | Detalhe |
|---|---|---|
| **Scoring Engine** | ✅ Real | Fórmula funcional, recalibrável, com testes |
| **Brazil Fit Score** | ✅ Real | Média de 9 sub-dimensões calculada em tempo real |
| **API REST** | ✅ Real | CRUD completo com Express + SQLite + Drizzle |
| **Interface completa** | ✅ Real | React + shadcn/ui, todas as telas funcionais |
| **Filtros e busca** | ✅ Real | Filtro por categoria, status, busca textual |
| **Configuração de pesos** | ✅ Real | Sliders + recálculo em massa via API |
| **Dark mode** | ✅ Real | Tema persistido em memória, sem localStorage |
| **Oportunidades (dados)** | 🟡 Simulado | 17 oportunidades com dados realistas, criadas no `server/seed.ts` |
| **Evidências (snippets)** | 🟡 Simulado | 15+ snippets realistas, mas não coletados ao vivo |
| **Concorrentes** | 🟡 Simulado | 9+ concorrentes com dados reais mas inseridos manualmente |
| **Conectores (coleta)** | 🟡 Stubado | Registros na tabela `sources`, mas sem coleta automática |
| **Decisão manual (userDecision)** | ✅ Real | Override manual com persistência, separado do score |
| **Twitter/YouTube** | 🔴 Requer API key | Stubs prontos, precisam de token para funcionar |
| **Reddit/Product Hunt** | 🔴 Requer API key | Stubs prontos, dados públicos usados como exemplo |
| **Clustering / NLP** | 🔴 Não implementado (V3) | Planejado com embeddings, atualmente rule-based |
| **Autenticação** | 🔴 Não implementado (V2) | Sem login/sessão |

Todo dado simulado está claramente em `server/seed.ts`. Os conectores stubados estão na tabela `sources` com status que indica se precisam de API key.

---

## Limitações da V1

- Os dados são **simulados** (seed estático) — não há coleta automática em tempo real
- **Sem autenticação** — qualquer pessoa com acesso à URL pode modificar pesos e oportunidades
- **Sem agendamento** — a coleta de sinais precisa ser disparada manualmente
- SQLite é adequado para uso local/individual; para produção multi-usuário, migre para PostgreSQL

---

## Próximos Passos

Veja o roadmap completo em [docs/roadmap.md](docs/roadmap.md).

---

## Documentação Completa

| Documento | Descrição |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Arquitetura, pipeline, módulos, rotas da API |
| [docs/scoring.md](docs/scoring.md) | Fórmula de score, dimensões, pesos, limiares |
| [docs/connectors.md](docs/connectors.md) | Conectores, interface, como adicionar novos |
| [docs/roadmap.md](docs/roadmap.md) | Roadmap V1 → V2 → V3 |

---

## Licença

MIT
