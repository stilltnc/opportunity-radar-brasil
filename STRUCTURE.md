# Estrutura do Projeto — Opportunity Radar Brasil

```
opportunity-radar/
├── README.md                         # Documentação principal
├── STRUCTURE.md                      # Este arquivo — mapa do projeto
├── .env.example                      # Variáveis de ambiente (V2+)
├── .gitignore                        # Ignora node_modules, dist, *.db
├── package.json                      # Dependências e scripts npm
├── package-lock.json                 # Lock de dependências
├── tsconfig.json                     # Configuração TypeScript
├── tailwind.config.ts                # Configuração Tailwind CSS
├── postcss.config.js                 # Configuração PostCSS
├── vite.config.ts                    # Configuração Vite (frontend)
├── drizzle.config.ts                 # Configuração Drizzle ORM
├── components.json                   # Configuração shadcn/ui
│
├── shared/                           # Código compartilhado (frontend + backend)
│   └── schema.ts                     # ⭐ MODELO DE DADOS — todas as tabelas, types, constantes
│
├── server/                           # Backend (Express + SQLite)
│   ├── index.ts                      # Entry point — inicia o Express server
│   ├── routes.ts                     # ⭐ API ROUTES — todos os endpoints REST
│   ├── storage.ts                    # ⭐ STORAGE — interface + implementação Drizzle/SQLite
│   ├── scoring.ts                    # ⭐ SCORING ENGINE — cálculo do score e Brazil Fit
│   ├── seed.ts                       # ⭐ SEED DATA — 17 oportunidades, evidências, concorrentes
│   ├── vite.ts                       # Integração Vite dev server com Express
│   └── static.ts                     # Servir assets estáticos em produção
│
├── client/                           # Frontend (React + Vite)
│   ├── index.html                    # HTML template
│   └── src/
│       ├── main.tsx                  # Entry point React
│       ├── App.tsx                   # ⭐ ROTAS + LAYOUT — sidebar + pages
│       ├── index.css                 # ⭐ TEMA — cores light/dark, variáveis CSS
│       │
│       ├── pages/                    # Páginas da aplicação
│       │   ├── dashboard.tsx         # ⭐ Dashboard — KPIs, ranking, gráficos
│       │   ├── opportunities.tsx     # ⭐ Lista — cards/lista com filtros
│       │   ├── opportunity-detail.tsx # ⭐ Dossiê — tabs com score, evidence, competitors, MVP
│       │   ├── settings.tsx          # ⭐ Score — sliders de peso, recalcular
│       │   ├── connectors.tsx        # ⭐ Conectores — fontes com toggle on/off
│       │   └── not-found.tsx         # Página 404
│       │
│       ├── components/               # Componentes customizados
│       │   ├── app-sidebar.tsx       # Sidebar de navegação
│       │   └── ui/                   # shadcn/ui components (gerados, não editar)
│       │       ├── badge.tsx
│       │       ├── button.tsx
│       │       ├── card.tsx
│       │       ├── ... (40+ componentes)
│       │       └── tooltip.tsx
│       │
│       ├── lib/                      # Utilitários
│       │   ├── queryClient.ts        # TanStack Query config + apiRequest()
│       │   ├── theme.tsx             # ThemeProvider (dark mode)
│       │   └── utils.ts             # cn() helper
│       │
│       └── hooks/                    # React hooks
│           ├── use-toast.ts          # Toast notifications
│           └── use-mobile.tsx        # Detecção mobile
│
├── tests/                            # Testes
│   ├── scoring.test.ts              # ⭐ 41 unit tests: scoring, Brazil Fit, getEffectiveStatus
│   └── api.test.ts                  # ⭐ 163 integration tests: API, seed, stats, coerência
│
├── docs/                             # Documentação detalhada
│   ├── architecture.md              # Arquitetura, pipeline, módulos, API
│   ├── scoring.md                   # Fórmula, dimensões, pesos, limiares
│   ├── connectors.md                # Interface de conectores, como adicionar
│   └── roadmap.md                   # V1 → V2 → V3
│
└── script/                           # Scripts de build
    └── build.ts                      # Build de produção (Vite + esbuild)
```

## Arquivos-chave para entender a lógica

1. **`shared/schema.ts`** — Modelo de dados + `getEffectiveStatus()` (recommendation vs userDecision)
2. **`server/scoring.ts`** — Motor de scoring: `calculateScore()`, `calculateBrazilFit()`, `getRecommendation()`
3. **`server/seed.ts`** — Todos os dados simulados + 2 user decision overrides de demo
4. **`server/routes.ts`** — API REST incluindo `PATCH /decision` (decisão manual)
5. **`server/storage.ts`** — Interface de persistência com stats que separam auto vs manual
6. **`client/src/pages/opportunity-detail.tsx`** — Dossiê com recomendação automática e decisão manual separadas

## Como rodar

```bash
npm install          # instala dependências
npx drizzle-kit push # cria tabelas no SQLite
npm run dev          # inicia em http://localhost:5000
npm test             # 41 unit tests do scoring
npm run test:api     # 163 integration tests (com server rodando)
```
