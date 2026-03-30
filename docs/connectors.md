# Conectores — Opportunity Radar Brasil

## Visão Geral

Os conectores são adaptadores que coletam sinais de fontes externas e os normalizam para o formato `RawSignal`. Na V1, todos os conectores são **stubs simulados** — retornam dados realistas pré-definidos para demonstração. Na V2, cada stub será substituído por uma implementação real com chamadas às APIs correspondentes.

---

## Interface do Conector

Cada conector deve implementar a interface `ISignalCollector`:

```typescript
// server/collectors/types.ts

export interface ISignalCollector {
  /**
   * Coleta sinais da fonte e retorna uma lista normalizada.
   * Deve ser idempotente e tolerante a falhas.
   */
  collect(): Promise<RawSignal[]>;
}

export interface RawSignal {
  sourceId: number;       // ID da fonte na tabela `sources`
  sourceUrl?: string;     // URL original do conteúdo
  title?: string;         // Título do post/review/tweet
  content: string;        // Conteúdo completo (obrigatório)
  author?: string;        // Autor ou username
  createdAt: string;      // ISO 8601 (ex: "2026-03-30T14:00:00Z")
  metadata?: string;      // JSON stringificado com dados extras
}
```

---

## Lista de Conectores

| # | Nome | Tipo | Status | API Key Necessária |
|---|------|------|--------|-------------------|
| 1 | Reddit | `reddit` | Ativo (simulado) | V2: `REDDIT_CLIENT_ID` + `REDDIT_CLIENT_SECRET` |
| 2 | Product Hunt | `producthunt` | Ativo (simulado) | V2: `PRODUCTHUNT_TOKEN` |
| 3 | X/Twitter | `twitter` | Inativo (stub) | `TWITTER_BEARER_TOKEN` |
| 4 | G2 Reviews | `g2` | Ativo (simulado) | Não (web scraping público) |
| 5 | Reclame Aqui | `reclameaqui` | Ativo (simulado) | Não (web scraping público) |
| 6 | YouTube Comments | `youtube` | Inativo (stub) | `YOUTUBE_API_KEY` |
| 7 | App Store Reviews | `appstore` | Ativo (simulado) | Não (iTunes RSS feed) |
| 8 | Indie Hackers | `indiehackers` | Ativo (simulado) | Não |
| 9 | Y Combinator RFS | `yc_rfs` | Ativo (simulado) | Não |
| 10 | Manual / Pesquisa | `manual` | Ativo | Não |

### Status dos conectores

| Status | Descrição |
|--------|-----------|
| **Ativo (simulado)** | Retorna dados pré-definidos realistas. Não faz chamadas externas. |
| **Inativo (stub)** | Esqueleto criado mas desabilitado por padrão (requer API key). |
| **Ativo** | Funcional em V1 com dados inseridos manualmente. |

---

## Detalhes por Conector

### 1. Reddit
**Subreddits monitorados:** r/SaaS, r/startups, r/smallbusiness, r/Brasil, r/brdev, r/empreendedorismo

**V2 — Como implementar:**
```typescript
import { ISignalCollector, RawSignal } from "./types";

export class RedditCollector implements ISignalCollector {
  private clientId = process.env.REDDIT_CLIENT_ID!;
  private clientSecret = process.env.REDDIT_CLIENT_SECRET!;

  async collect(): Promise<RawSignal[]> {
    const token = await this.getAccessToken();
    const subreddits = ["SaaS", "startups", "brdev", "brasil"];
    const signals: RawSignal[] = [];

    for (const sub of subreddits) {
      const posts = await fetch(
        `https://oauth.reddit.com/r/${sub}/new?limit=100`,
        { headers: { Authorization: `Bearer ${token}` } }
      ).then(r => r.json());

      for (const post of posts.data.children) {
        signals.push({
          sourceId: 1,
          sourceUrl: `https://reddit.com${post.data.permalink}`,
          title: post.data.title,
          content: post.data.selftext || post.data.title,
          author: post.data.author,
          createdAt: new Date(post.data.created_utc * 1000).toISOString(),
          metadata: JSON.stringify({
            score: post.data.score,
            numComments: post.data.num_comments,
            subreddit: sub,
          }),
        });
      }
    }

    return signals;
  }

  private async getAccessToken(): Promise<string> {
    const res = await fetch("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    const data = await res.json();
    return data.access_token;
  }
}
```

---

### 2. Product Hunt
**Foco:** Posts com comentários negativos, feature requests, alternativas buscadas

**V2 — Endpoint GraphQL:**
```
POST https://api.producthunt.com/v2/api/graphql
Authorization: Bearer PRODUCTHUNT_TOKEN
```

Query de exemplo:
```graphql
query {
  posts(order: NEWEST, first: 50) {
    edges {
      node {
        name
        tagline
        description
        votesCount
        commentsCount
        url
        createdAt
      }
    }
  }
}
```

---

### 3. X/Twitter (inativo na V1)
**Motivo de estar inativo:** A API v2 do Twitter/X requer autenticação e tem custos elevados no nível gratuito.

**V2 — Busca por queries de dor:**
```
GET https://api.twitter.com/2/tweets/search/recent
Authorization: Bearer TWITTER_BEARER_TOKEN
query: "preciso de um app que" OR "não existe ferramenta" OR "alguém sabe um SaaS" lang:pt
```

Para ativar: adicione `TWITTER_BEARER_TOKEN` ao `.env` e altere o status do conector para `active` via `PATCH /api/sources/3`.

---

### 4. G2 Reviews
**Foco:** Reviews com 1–3 estrelas de categorias SaaS relevantes, com campo "What do you dislike?"

**V2 — Web extraction público** (sem API oficial):
```typescript
// Extrair via puppeteer ou playwright
// URL padrão: https://www.g2.com/categories/[categoria]
// Filtrar por: "Negative Reviews" + data recente
```

---

### 5. Reclame Aqui
**Foco:** Reclamações de serviços digitais e SaaS no Brasil

**V2 — API não-oficial ou web extraction:**
```
GET https://iosearch.reclameaqui.com.br/raichu-io-site-search-v1/query/companyComplains/10/0
?q=[nome_empresa]
```

---

### 6. YouTube Comments (inativo na V1)
**Foco:** Comentários em vídeos de tutoriais ("como fazer X"), reviews de ferramentas e listas de "melhores apps"

**V2 — YouTube Data API v3:**
```bash
GET https://www.googleapis.com/youtube/v3/commentThreads
?key=YOUTUBE_API_KEY
&videoId=[VIDEO_ID]
&maxResults=100
&order=relevance
```

Para ativar: adicione `YOUTUBE_API_KEY` ao `.env` e altere o status do conector para `active`.

---

### 7. App Store Reviews
**Foco:** Reviews negativas de apps concorrentes na App Store brasileira

**V2 — iTunes RSS feed (sem API key):**
```
GET https://itunes.apple.com/br/rss/customerreviews/id=[APP_ID]/sortBy=mostRecent/json
```

---

### 8. Indie Hackers
**Foco:** Posts de fundadores pedindo feedback, compartilhando dores do mercado

**V2 — Web extraction** (sem API oficial):
```
GET https://www.indiehackers.com/feed.rss
```

---

### 9. Y Combinator RFS
**Foco:** Setores onde o YC quer ver startups — sinal de mercado relevante

**V2 — Web extraction da página RFS:**
```
GET https://www.ycombinator.com/rfs
```

---

### 10. Manual / Pesquisa
**Foco:** Oportunidades identificadas pelo próprio fundador via pesquisa qualitativa, entrevistas com clientes ou intuição de mercado.

**Como usar:** Crie a oportunidade diretamente via `POST /api/opportunities` com todos os campos preenchidos.

---

## Como Adicionar um Novo Conector

### Passo 1: Crie o arquivo do conector

```bash
touch server/collectors/meu-conector.ts
```

```typescript
// server/collectors/meu-conector.ts
import { ISignalCollector, RawSignal } from "./types";

export class MeuConector implements ISignalCollector {
  async collect(): Promise<RawSignal[]> {
    // 1. Autenticar na API (se necessário)
    // 2. Fazer as requisições
    // 3. Normalizar para RawSignal[]
    // 4. Retornar
    return [];
  }
}
```

### Passo 2: Registre a fonte no banco

Via seed (para dados iniciais) ou via API:
```bash
curl -X POST http://localhost:5000/api/sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Meu Conector",
    "type": "meu_conector",
    "status": "active",
    "description": "Descrição do que este conector coleta",
    "signalCount": 0
  }'
```

Anote o `id` retornado — use-o como `sourceId` nos `RawSignal`s.

### Passo 3: Adicione variáveis de ambiente (se necessário)

Em `.env`:
```
MEU_CONECTOR_API_KEY=sua_chave_aqui
```

Em `.env.example`:
```
# Meu Conector (V2)
# MEU_CONECTOR_API_KEY=
```

### Passo 4: Registre no pipeline de coleta

```typescript
// server/pipeline.ts (V2)
import { MeuConector } from "./collectors/meu-conector";

const collectors: ISignalCollector[] = [
  new RedditCollector(),
  new ProductHuntCollector(),
  new MeuConector(), // ← adicione aqui
];

export async function runPipeline() {
  for (const collector of collectors) {
    const signals = await collector.collect();
    await saveRawSignals(signals);
  }
  await extractPains();
  await clusterProblems();
  await recalculateScores();
}
```

### Passo 5: Teste localmente

```bash
# Teste unitário
npx tsx -e "import { MeuConector } from './server/collectors/meu-conector'; new MeuConector().collect().then(console.log)"
```

---

## O Que É Real vs. Simulado na V1

| Aspecto | V1 (atual) | V2 |
|---------|-----------|-----|
| Coleta de dados | Seed estático | APIs reais em tempo real |
| Extração de dores | Manual (seed) | Algoritmo ou LLM |
| Clusterização | Manual (seed) | Automática |
| Agendamento | Nenhum | Cron job (a cada 6h) |
| Evidências | Criadas no seed | Coletadas dos sinais reais |
| Concorrentes | Mapeados manualmente | Semi-automático com enriquecimento |

---

## Arquivo `.env.example`

```bash
# Opportunity Radar Brasil - Environment Variables
# V1 does not require any API keys. These are for V2+ integrations.

# Reddit API (V2)
# REDDIT_CLIENT_ID=
# REDDIT_CLIENT_SECRET=

# Twitter/X API (V2)
# TWITTER_BEARER_TOKEN=

# YouTube Data API (V2)
# YOUTUBE_API_KEY=

# Product Hunt API (V2)
# PRODUCTHUNT_TOKEN=

# OpenAI / Anthropic for AI-powered pain extraction (V3)
# OPENAI_API_KEY=
# ANTHROPIC_API_KEY=

# Database (V2+ for PostgreSQL)
# DATABASE_URL=postgresql://user:pass@host:5432/opportunity_radar

PORT=5000
```

---

## Schema Completo de `RawSignal`

```typescript
// shared/schema.ts
export const rawSignals = sqliteTable("raw_signals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sourceId: integer("source_id").notNull(),  // FK → sources.id
  sourceUrl: text("source_url"),             // URL original do conteúdo
  title: text("title"),                      // Título (opcional para tweets, etc.)
  content: text("content").notNull(),        // Texto completo
  author: text("author"),                    // Username ou nome
  createdAt: text("created_at").notNull(),   // ISO 8601
  metadata: text("metadata"),               // JSON livre para dados extras
});
```

### Boas práticas para o campo `metadata`

Use `metadata` para armazenar dados específicos da fonte sem alterar o schema:

```json
// Reddit
{"score": 847, "numComments": 124, "subreddit": "brdev", "flair": "Ajuda"}

// Product Hunt
{"votesCount": 312, "topics": ["SaaS", "Productivity"], "featured": true}

// Twitter/X
{"retweetCount": 45, "likeCount": 230, "replyCount": 18, "lang": "pt"}

// G2
{"rating": 2, "category": "CRM", "verified": true, "helpful": 34}

// App Store
{"appId": "1234567890", "rating": 1, "version": "2.3.1", "country": "BR"}
```
