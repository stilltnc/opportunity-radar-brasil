# Arquitetura — Opportunity Radar Brasil

## Visão Geral

O Opportunity Radar Brasil é uma aplicação web monolítica com separação clara entre frontend (React SPA) e backend (Express API). Ambos rodam no mesmo processo Node.js em desenvolvimento, com o Vite servindo o frontend em modo de desenvolvimento e o Express servindo os arquivos estáticos em produção.

```
┌──────────────────────────────────────────────────────────────┐
│                        BROWSER                               │
│                                                              │
│   ┌──────────┐  ┌───────────────┐  ┌────────────────────┐   │
│   │Dashboard │  │Oportunidades  │  │Dossier da Opp.     │   │
│   └──────────┘  └───────────────┘  └────────────────────┘   │
│   ┌──────────┐  ┌───────────────┐                            │
│   │Conectores│  │Configurações  │                            │
│   └──────────┘  └───────────────┘                            │
│                                                              │
│   React 18 + TypeScript + Tailwind CSS + shadcn/ui           │
│   TanStack Query (cache/fetching) + Wouter (roteamento)      │
└────────────────────────┬─────────────────────────────────────┘
                         │ HTTP/JSON (fetch)
                         ▼
┌──────────────────────────────────────────────────────────────┐
│                    EXPRESS API (porta 5000)                   │
│                                                              │
│  GET  /api/stats                                             │
│  GET  /api/opportunities          POST /api/opportunities    │
│  GET  /api/opportunities/:id      PATCH /api/opportunities/:id│
│  DELETE /api/opportunities/:id                               │
│  GET  /api/opportunities/:id/evidences                       │
│  POST /api/opportunities/:id/evidences                       │
│  GET  /api/opportunities/:id/competitors                     │
│  POST /api/opportunities/:id/competitors                     │
│  GET  /api/sources                PATCH /api/sources/:id     │
│  GET  /api/score-weights                                     │
│  PATCH /api/score-weights/:dimension                         │
│  POST /api/score-weights/reset                               │
│  POST /api/recalculate-scores                                │
│                                                              │
│  server/routes.ts → server/storage.ts → server/scoring.ts   │
└────────────────────────┬─────────────────────────────────────┘
                         │ Drizzle ORM (better-sqlite3)
                         ▼
┌──────────────────────────────────────────────────────────────┐
│                     SQLite (data.db)                         │
│                                                              │
│  sources        raw_signals      extracted_pains             │
│  opportunities  evidences        competitors                 │
│  score_weights                                               │
└──────────────────────────────────────────────────────────────┘
```

---

## Pipeline de Processamento de Sinais

A V1 executa o pipeline de forma simulada via seed. Na V2+, cada estágio será automatizado.

```
[1] INGESTÃO
    Coletores leem fontes externas (Reddit, Product Hunt, etc.)
    → Salva em raw_signals
         │
         ▼
[2] NORMALIZAÇÃO
    Converte formatos heterogêneos para RawSignal padrão
    (título, conteúdo, autor, data, metadados)
         │
         ▼
[3] EXTRAÇÃO DE DORES
    Identifica frases de dor no conteúdo bruto
    → Salva em extracted_pains (pain_statement, intensity, frequency)
         │
         ▼
[4] DEDUPLICAÇÃO
    Remove sinais duplicados por similaridade de conteúdo
    (hash ou embedding cosine similarity na V3)
         │
         ▼
[5] CLUSTERIZAÇÃO
    Agrupa dores similares em temas/problemas
    (keyword matching na V1, embeddings na V3)
         │
         ▼
[6] ENRIQUECIMENTO
    Adiciona evidências, contexto de mercado e ICP sugerido
    → Popula tabela evidences
         │
         ▼
[7] BRAZIL FIT
    Avalia 9 sub-dimensões de aderência ao mercado BR
    → Campo brazil_fit na tabela opportunities
         │
         ▼
[8] GERAÇÃO DE MVP
    Produz plano de MVP em 7 e 30 dias, canal e pricing
    → Campos mvp_7days, mvp_30days, initial_channel, suggested_pricing
         │
         ▼
[9] SCORING
    Calcula totalScore = Σ(valor × peso) para 10 dimensões
    Define recomendação: build_now / monitor / discard
         │
         ▼
[10] FEED
    Oportunidades ordenadas por totalScore disponíveis na API
    → GET /api/opportunities
```

---

## Módulos do Sistema

### Signal Collector (`server/collectors/`)
**Responsabilidade:** Conectar-se a fontes externas e retornar sinais brutos padronizados.

Cada coletor implementa `ISignalCollector`:
```typescript
interface ISignalCollector {
  collect(): Promise<RawSignal[]>;
}
```

Na V1, os coletores são stubs que simulam a coleta. Na V2, implementam chamadas reais às APIs.

---

### Pain Extractor
**Responsabilidade:** Processar o conteúdo bruto dos sinais e extrair declarações de dor com intensidade e frequência estimadas.

Na V1: lógica baseada em palavras-chave (regex).
Na V3: LLM (GPT-4 / Claude) para extração semântica.

Saída → tabela `extracted_pains`.

---

### Problem Clustering
**Responsabilidade:** Agrupar dores semelhantes em temas de problema únicos, eliminando redundância.

Na V1: agrupamento manual por categoria.
Na V3: clustering por embeddings vetoriais (cosine similarity).

---

### Competitor Mapper
**Responsabilidade:** Mapear soluções existentes para cada cluster de problema, identificando fraquezas e participação de mercado.

Saída → tabela `competitors` com campos: `name`, `url`, `pricing`, `weaknesses`, `market_share`.

---

### Brazil Fit Evaluator (`server/scoring.ts → calculateBrazilFit`)
**Responsabilidade:** Calcular o score de aderência ao mercado brasileiro como média aritmética simples das 9 sub-dimensões:

- PIX / pagamentos instantâneos
- Fit com WhatsApp como canal
- Integrações de pagamento local (boleto, parcelamento)
- Comportamento de PMEs brasileiras
- Adaptação de idioma (português nativo)
- Adequação cultural
- Conformidade regulatória e fiscal (LGPD, NF-e, MEI)
- Ticket plausível para o mercado BR
- Canal de aquisição viável no Brasil

---

### MVP Generator
**Responsabilidade:** Produzir um plano de MVP concreto em dois horizontes de tempo (7 dias e 30 dias), com canal inicial e pricing sugerido.

Na V1: gerado manualmente no seed.
Na V3: LLM com prompt estruturado.

---

### Scoring Engine (`server/scoring.ts`)
**Responsabilidade:** Calcular o score total de cada oportunidade aplicando a fórmula de soma ponderada.

```typescript
// Pesos padrão (somam 1.0)
export const DEFAULT_WEIGHTS = {
  painIntensity: 0.15,
  painFrequency: 0.10,
  urgency: 0.10,
  willingnessToPay: 0.15,
  distributionEase: 0.10,
  icpClarity: 0.08,
  mvpSimplicity: 0.10,
  implementationRisk: 0.07,
  competitiveSaturation: 0.05,
  brazilFit: 0.10,
};
```

Expõe: `calculateScore()`, `calculateBrazilFit()`, `getRecommendation()`, `weightsFromDb()`.

---

### Recommendation Feed (`server/routes.ts → GET /api/opportunities`)
**Responsabilidade:** Servir oportunidades ordenadas por `totalScore` com filtros por categoria, status, score mínimo e busca textual.

---

### Dossier Generator
**Responsabilidade:** Agregar todos os dados de uma oportunidade (score breakdown, evidências, concorrentes, plano MVP) em uma única resposta.

Endpoint: `GET /api/opportunities/:id` → retorna a oportunidade enriquecida com `evidences`, `competitors` e `scoreBreakdown`.

---

## Estrutura de Arquivos

```
opportunity-radar/
├── client/                     # Frontend React (SPA)
│   ├── index.html
│   └── src/
│       ├── App.tsx             # Configuração de rotas e providers
│       ├── main.tsx            # Entry point React
│       ├── index.css           # Estilos globais + variáveis CSS
│       ├── components/
│       │   ├── app-sidebar.tsx # Sidebar de navegação
│       │   └── ui/             # Componentes shadcn/ui (40+ componentes)
│       ├── pages/
│       │   ├── dashboard.tsx       # Página inicial com KPIs
│       │   ├── opportunities.tsx   # Lista de oportunidades com filtros
│       │   ├── opportunity-detail.tsx # Dossier completo
│       │   ├── connectors.tsx      # Gerenciamento de fontes
│       │   ├── settings.tsx        # Configuração de pesos
│       │   └── not-found.tsx       # Página 404
│       ├── hooks/
│       │   ├── use-mobile.tsx  # Detecção de mobile
│       │   └── use-toast.ts    # Hook de notificações
│       └── lib/
│           ├── queryClient.ts  # Configuração TanStack Query
│           ├── theme.tsx       # Provider de tema (dark/light)
│           └── utils.ts        # cn() e helpers
│
├── server/                     # Backend Express
│   ├── index.ts                # Entry point (cria servidor HTTP)
│   ├── routes.ts               # Todas as rotas da API REST
│   ├── storage.ts              # Camada de acesso a dados (DatabaseStorage)
│   ├── scoring.ts              # Motor de scoring e Brazil Fit
│   ├── seed.ts                 # Dados iniciais (17 oportunidades)
│   ├── vite.ts                 # Integração Vite dev server
│   └── static.ts               # Servir build estático em produção
│
├── shared/
│   └── schema.ts               # Schema Drizzle + tipos + constantes
│
├── script/
│   └── build.ts                # Script de build (esbuild + vite)
│
├── docs/                       # Documentação (este diretório)
├── drizzle.config.ts           # Configuração do Drizzle Kit
├── vite.config.ts              # Configuração do Vite
├── tailwind.config.ts          # Configuração do Tailwind
├── tsconfig.json               # Configuração TypeScript
├── package.json
├── .env.example
└── data.db                     # Banco SQLite (gerado automaticamente)
```

---

## Rotas da API

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/stats` | KPIs gerais (total, build_now, monitor, discard, avg score) |
| `GET` | `/api/opportunities` | Lista de oportunidades com filtros opcionais |
| `POST` | `/api/opportunities` | Cria nova oportunidade (calcula score automaticamente) |
| `GET` | `/api/opportunities/:id` | Dossier completo (oportunidade + evidências + concorrentes + breakdown) |
| `PATCH` | `/api/opportunities/:id` | Atualiza oportunidade (recalcula score) |
| `DELETE` | `/api/opportunities/:id` | Remove oportunidade e dados relacionados |
| `GET` | `/api/opportunities/:id/evidences` | Lista evidências de uma oportunidade |
| `POST` | `/api/opportunities/:id/evidences` | Adiciona evidência |
| `GET` | `/api/opportunities/:id/competitors` | Lista concorrentes de uma oportunidade |
| `POST` | `/api/opportunities/:id/competitors` | Adiciona concorrente |
| `GET` | `/api/sources` | Lista todos os conectores/fontes |
| `PATCH` | `/api/sources/:id` | Atualiza status de um conector |
| `GET` | `/api/score-weights` | Lista pesos de todas as dimensões |
| `PATCH` | `/api/score-weights/:dimension` | Atualiza peso de uma dimensão |
| `POST` | `/api/score-weights/reset` | Restaura pesos para os valores padrão |
| `POST` | `/api/recalculate-scores` | Recalcula scores de todas as oportunidades |

### Filtros disponíveis em `GET /api/opportunities`

| Parâmetro | Tipo | Exemplo |
|-----------|------|---------|
| `category` | string | `?category=Jurídico` |
| `status` | string | `?status=build_now` |
| `minScore` | number | `?minScore=6.5` |
| `search` | string | `?search=freelancer` |

---

## Decisões Técnicas

### Por que SQLite?
Simplicidade máxima para a V1. Zero configuração de servidor de banco, arquivo único (`data.db`), suporte nativo ao Node via `better-sqlite3`. Para produção multi-usuário, o Drizzle facilita a migração para PostgreSQL — basta trocar o driver e a string de conexão.

### Por que Drizzle ORM?
ORM type-safe com inferência de tipos diretamente do schema. Evita discrepâncias entre tipos TypeScript e o banco de dados. Syntax próxima ao SQL, facilitando a escrita de queries complexas. O `drizzle-zod` gera schemas de validação Zod automaticamente a partir das tabelas.

### Por que shadcn/ui?
Componentes compostos e acessíveis baseados em Radix UI, sem lock-in de biblioteca. O código dos componentes fica no repositório (`client/src/components/ui/`), permitindo customização total sem overrides de CSS. Integração nativa com Tailwind.

### Por que Recharts?
Biblioteca de gráficos construída sobre D3, com API declarativa em React. Leve, composável e com suporte a temas via CSS variables — alinha perfeitamente com o design system do shadcn/ui.

### Por que Wouter em vez de React Router?
Wouter é minimalista (~2KB), suficiente para as 5 rotas da aplicação. Sem context desnecessário, mais rápido de configurar.

### Por que TanStack Query?
Cache automático de requisições, invalidação declarativa, estados de loading/error prontos, e deduplicação de requests — tudo isso sem Redux ou gerenciamento de estado manual.
