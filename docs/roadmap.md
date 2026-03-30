# Roadmap — Opportunity Radar Brasil

## Visão de Longo Prazo

O Opportunity Radar Brasil evolui de um protótipo local com dados simulados para um agente autônomo de inteligência de mercado que roda 24/7, coleta sinais reais, extrai padrões com IA e envia alertas quando uma oportunidade atinge o limiar de ação.

---

## V1 — Protótipo Funcional (atual)

**Status:** Concluído

### O que está incluído

- [x] Interface web completa (React + shadcn/ui + Tailwind)
- [x] Dashboard com KPIs e gráfico de distribuição por categoria
- [x] Lista de oportunidades com filtros por categoria, status, score e busca textual
- [x] Dossier completo de cada oportunidade com score breakdown, gráfico radar Brazil Fit, evidências, concorrentes e plano MVP
- [x] Engine de scoring com 10 dimensões e pesos configuráveis
- [x] Brazil Fit Score composto de 9 sub-dimensões brasileiras
- [x] Página de configuração de pesos com sliders e recalculate
- [x] Gerenciamento de conectores com toggle ativo/inativo
- [x] Modo escuro e claro com persistência
- [x] Design responsivo (mobile, tablet, desktop)
- [x] 17 oportunidades realistas pré-carregadas via seed
- [x] 10 conectores registrados (8 simulados ativos, 2 stubs inativos)
- [x] API REST completa (16 endpoints)
- [x] Schema type-safe com Drizzle ORM + SQLite
- [x] Documentação completa (README, architecture, scoring, connectors, roadmap)

### Limitações conhecidas

- Dados simulados — nenhum conector faz chamadas reais
- Sem autenticação ou controle de acesso
- Sem agendamento de coleta
- SQLite single-file (não recomendado para multi-usuário)
- Sem exportação de dados
- Sem histórico de scores ao longo do tempo

---

## V2 — Integrações Reais

**Horizonte:** 2–3 meses após V1

### Objetivo

Conectar o sistema a fontes de dados reais para que as oportunidades reflitam sinais genuínos do mercado, não dados estáticos.

### Funcionalidades planejadas

#### Conectores reais
- [ ] **Reddit API** — Coleta de posts e comentários de r/SaaS, r/brdev, r/empreendedorismo, r/startups
- [ ] **Product Hunt API** — Produtos lançados recentemente com análise de comentários
- [ ] **Twitter/X API** — Busca por queries de dor em português (`preciso de um app que`, `não existe ferramenta para`)
- [ ] **YouTube Data API** — Comentários em vídeos de tutoriais e reviews de ferramentas
- [ ] **Reclame Aqui** — Reclamações de serviços digitais no Brasil (web extraction)
- [ ] **App Store Reviews** — Reviews negativas de apps concorrentes (iTunes RSS)

#### Agendamento automático
- [ ] Cron job para coleta a cada 6 horas (usando `node-cron` ou similar)
- [ ] Fila de processamento para normalização e extração de dores
- [ ] Dashboard de monitoramento do pipeline (status de cada conector, erros, last run)

#### Autenticação
- [ ] Login com email + senha (ou magic link)
- [ ] Sessões persistentes
- [ ] Proteção de todas as rotas de escrita (POST, PATCH, DELETE)

#### Exportação
- [ ] Export de oportunidades para CSV
- [ ] Export do dossier em PDF
- [ ] Compartilhamento de oportunidade via link público (read-only)

#### Armazenamento
- [ ] Migração opcional para PostgreSQL (via Drizzle — troca de driver sem mudança de código)
- [ ] Histórico de scores por oportunidade (tabela `score_history`)
- [ ] Soft delete em vez de delete permanente

#### UX
- [ ] Notificações in-app quando uma oportunidade sobe de `monitor` para `build_now`
- [ ] Ordenação personalizável na lista (por data, score, signals)
- [ ] Paginação na lista de oportunidades
- [ ] Bulk actions (marcar várias como discard, exportar selecionadas)

---

## V3 — Agente Autônomo

**Horizonte:** 4–6 meses após V2

### Objetivo

Transformar o Opportunity Radar em um agente verdadeiramente autônomo que descobre, classifica e alerta sobre oportunidades sem intervenção humana. O fundador configura uma vez e recebe um briefing semanal com as melhores oportunidades.

### Funcionalidades planejadas

#### IA para extração de dores
- [ ] **LLM para extração semântica** — Uso de GPT-4 ou Claude para identificar pain statements, intensidade e frequência diretamente do texto bruto, sem regex
- [ ] **Prompt estruturado** para garantir saída JSON consistente:
  ```
  Analise o texto abaixo e extraia:
  - pain_statement: frase que descreve a dor principal
  - intensity: 1-10 (quão forte é a dor)
  - frequency: 1-10 (com que frequência ocorre)
  - icp_hint: perfil do autor
  Retorne JSON.
  ```
- [ ] Cache de resultados LLM para reduzir custo de tokens

#### Clusterização por embeddings
- [ ] **Embeddings vetoriais** (OpenAI `text-embedding-3-small` ou `all-MiniLM-L6-v2` local) para cada pain statement
- [ ] **Clustering semântico** (HDBSCAN ou K-Means) para agrupar dores similares automaticamente
- [ ] Detecção de temas emergentes — oportunidades novas surgindo no radar

#### Alertas e notificações
- [ ] **Email semanal** com top 5 oportunidades da semana (template HTML)
- [ ] **Webhook** para integrar com Slack, Discord ou Notion
- [ ] **Threshold alerts** — notificação imediata quando uma oportunidade atinge score ≥ 7.0

#### Multi-usuário e SaaS
- [ ] Multi-tenancy — cada usuário tem seu próprio workspace isolado
- [ ] Planos de assinatura (gratuito, pro, time)
- [ ] Configurações por usuário: pesos do score, categorias de interesse, canais de notificação
- [ ] API key para integrações externas

#### Deploy e infraestrutura
- [ ] **Containerização** com Docker + docker-compose
- [ ] **Deploy em Railway, Render ou Fly.io** (configuração zero)
- [ ] **PostgreSQL em produção** (Neon, Supabase ou Railway)
- [ ] **Monitoramento** com Sentry (erros) e Uptime Kuma (disponibilidade)
- [ ] CI/CD com GitHub Actions

#### Inteligência avançada
- [ ] Score de tendência — oportunidades com crescimento rápido no número de sinais
- [ ] Detecção de sazonalidade — padrões que se repetem em épocas do ano
- [ ] Análise de concorrentes automática — busca de alternativas via APIs de diretórios SaaS
- [ ] Sugestão de diferenciação gerada por LLM com base nas fraquezas dos concorrentes

---

## Tabela Resumo

| Capability | V1 | V2 | V3 |
|---|:---:|:---:|:---:|
| Interface web completa | ✅ | ✅ | ✅ |
| Scoring engine configurável | ✅ | ✅ | ✅ |
| Dados simulados (seed) | ✅ | ✅ | ✅ |
| Conectores reais (Reddit, PH, Twitter) | — | ✅ | ✅ |
| Coleta agendada (cron) | — | ✅ | ✅ |
| Autenticação | — | ✅ | ✅ |
| Exportação (CSV, PDF) | — | ✅ | ✅ |
| Histórico de scores | — | ✅ | ✅ |
| LLM para extração de dores | — | — | ✅ |
| Clustering por embeddings | — | — | ✅ |
| Alertas e notificações | — | — | ✅ |
| Multi-usuário / SaaS | — | — | ✅ |
| Deploy containerizado | — | — | ✅ |
| PostgreSQL em produção | — | ✅ | ✅ |

---

## Como Contribuir com o Roadmap

Se você está usando o Opportunity Radar e tem ideias, siga o processo:

1. **Abra uma issue** descrevendo a funcionalidade e o problema que ela resolve
2. **Relate o impacto** — quantos founders afeta? Com que frequência você precisaria disso?
3. **Proposta de implementação** — se tiver ideia de como implementar, inclua

As issues com mais votos e clareza de implementação entram no sprint seguinte.
