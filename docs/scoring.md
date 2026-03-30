# Sistema de Scoring — Opportunity Radar Brasil

## Filosofia

O score do Opportunity Radar é **transparente e explicável**. Em vez de uma caixa-preta de ML, usamos uma soma ponderada de dimensões com semântica clara. Qualquer founder consegue entender por que uma oportunidade recebeu determinado score e ajustar os pesos de acordo com sua visão de mercado.

---

## Fórmula Principal

```
Score Total = Σ (valor_dimensão × peso_dimensão)
```

Onde:
- `valor_dimensão` ∈ [1, 10] — escala de 1 (muito fraco) a 10 (muito forte)
- `peso_dimensão` ∈ [0, 1] — os pesos somam 1.0 no padrão
- `Score Total` ∈ [1, 10] — resultado final arredondado para 1 casa decimal

**Implementação em código (`server/scoring.ts`):**

```typescript
export function calculateScore(
  opportunity: Partial<Opportunity>,
  weights: Record<string, number>
): { totalScore: number; breakdown: ScoreBreakdown[] } {
  let totalScore = 0;
  const breakdown: ScoreBreakdown[] = [];

  for (const dim of DIMENSION_KEYS) {
    const value = opportunity[dim] ?? 5;
    const weight = weights[dim] ?? DEFAULT_WEIGHTS[dim] ?? 0.1;
    const weightedScore = value * weight;
    totalScore += weightedScore;
    breakdown.push({ dimension: dim, value, weight, weightedScore });
  }

  return { totalScore: Math.round(totalScore * 10) / 10, breakdown };
}
```

---

## As 10 Dimensões

### 1. Intensidade da Dor (`painIntensity`)

**O que mede:** Quão forte e dolorosa é a experiência negativa do usuário com o problema atual. Uma dor intensa gera frustração visível em posts, reviews e reclamações.

**Peso padrão: 0.15 (15%)** — A dimensão mais importante. Uma dor fraca raramente gera disposição a pagar.

**Escala de referência:**
| Score | Descrição |
|-------|-----------|
| 1–3 | Inconveniência menor, resolvida com workaround simples |
| 4–6 | Problema real, mas tolerável com as soluções atuais |
| 7–8 | Dor clara, pessoas ativamente procuram alternativas |
| 9–10 | Dor aguda, gera perda de tempo/dinheiro mensurável |

---

### 2. Frequência (`painFrequency`)

**O que mede:** Com que frequência o problema acontece na rotina do ICP. Um problema diário tem muito mais potencial de monetização do que um anual.

**Peso padrão: 0.10 (10%)**

**Escala de referência:**
| Score | Frequência |
|-------|------------|
| 1–3 | Ocorre algumas vezes por ano |
| 4–5 | Ocorre mensalmente |
| 6–7 | Ocorre toda semana |
| 8–10 | Ocorre diariamente ou múltiplas vezes por dia |

---

### 3. Urgência (`urgency`)

**O que mede:** Quão urgente o cliente considera resolver o problema agora. Alta urgência reduz o ciclo de vendas e aumenta a conversão.

**Peso padrão: 0.10 (10%)**

**Escala de referência:**
| Score | Urgência |
|-------|----------|
| 1–3 | "Seria bom ter algum dia" |
| 4–6 | "Quero resolver isso no próximo trimestre" |
| 7–8 | "Preciso resolver isso este mês" |
| 9–10 | "Preciso resolver isso esta semana" |

---

### 4. Disposição a Pagar (`willingnessToPay`)

**O que mede:** Sinais de que o ICP pagaria por uma solução — busca por alternativas pagas, reclamações sobre preço das soluções existentes, comparações de custo/benefício em fóruns.

**Peso padrão: 0.15 (15%)** — Junto com intensidade, é o maior preditor de sucesso comercial.

**Escala de referência:**
| Score | Sinal |
|-------|-------|
| 1–3 | Nenhum sinal de pagamento; esperam solução gratuita |
| 4–6 | Pagam por soluções adjacentes; incertos sobre este problema |
| 7–8 | Já pagam por soluções inferiores; dispostos a migrar |
| 9–10 | Ativamente buscam e pagam por esta solução |

---

### 5. Facilidade de Distribuição (`distributionEase`)

**O que mede:** Quão fácil é alcançar os primeiros 100 clientes sem budget de marketing expressivo. Comunidades ativas, canais orgânicos claros e ICP bem definido aumentam este score.

**Peso padrão: 0.10 (10%)**

**Escala de referência:**
| Score | Canal |
|-------|-------|
| 1–3 | Mercado fragmentado, sem canal claro, vendas enterprise |
| 4–6 | Há canais mas exigem esforço e budget |
| 7–8 | Comunidades ativas, SEO com volume, grupos no WhatsApp/Telegram |
| 9–10 | Canal viral intrínseco, PLG natural, compartilhamento orgânico |

---

### 6. Clareza do ICP (`icpClarity`)

**O que mede:** Quão bem definido é o perfil do cliente ideal. Um ICP claro reduz custo de aquisição, facilita copywriting e aumenta conversão.

**Peso padrão: 0.08 (8%)**

**Escala de referência:**
| Score | Clareza |
|-------|---------|
| 1–3 | "Qualquer pessoa que..." — ICP vago demais |
| 4–6 | Segmento definido, mas heterogêneo |
| 7–8 | Persona clara com cargo, tamanho de empresa e comportamento |
| 9–10 | ICP cirúrgico com dor específica, canal de aquisição e budget definidos |

---

### 7. Simplicidade do MVP (`mvpSimplicity`)

**O que mede:** Quão simples é construir um MVP funcional que valide a hipótese central. MVPs simples chegam mais rápido ao mercado e custam menos.

**Peso padrão: 0.10 (10%)**

**Escala de referência:**
| Score | Complexidade |
|-------|-------------|
| 1–3 | MVP exige infra complexa, integrações regulatórias ou hardware |
| 4–6 | MVP em 2–3 meses com time pequeno |
| 7–8 | MVP em 2–4 semanas por um desenvolvedor solo |
| 9–10 | MVP em menos de 1 semana (landing page, no-code, prototipagem) |

---

### 8. Risco de Implementação (`implementationRisk`)

**O que mede:** Riscos técnicos, regulatórios ou operacionais que podem bloquear a execução. **Score invertido: 10 = baixo risco, 1 = alto risco.**

**Peso padrão: 0.07 (7%)**

**Escala de referência:**
| Score | Risco |
|-------|-------|
| 1–3 | Alto risco: regulação complexa, dependência de API instável, hardware |
| 4–6 | Riscos gerenciáveis com planejamento |
| 7–8 | Riscos baixos, stack convencional |
| 9–10 | Risco mínimo, solução puramente de software sem dependências críticas |

---

### 9. Saturação Competitiva (`competitiveSaturation`)

**O que mede:** Nível de competição existente no espaço. **Score invertido: 10 = pouca competição (espaço aberto), 1 = mercado saturado.**

**Peso padrão: 0.05 (5%)** — Peso menor porque competição não é necessariamente ruim (valida o mercado). O diferencial está na execução e no Brazil Fit.

**Escala de referência:**
| Score | Competição |
|-------|------------|
| 1–3 | Mercado dominado por 2+ players consolidados com distribuição forte |
| 4–6 | Há players estabelecidos, mas com pontos cegos exploráveis |
| 7–8 | Poucos concorrentes, sem player dominante claro |
| 9–10 | Espaço praticamente vazio para o ICP e contexto específico |

---

### 10. Aderência Brasil (`brazilFit`)

**O que mede:** Compatibilidade com o contexto único do mercado brasileiro — pagamentos, cultura, regulação, comportamento de PMEs e canais de distribuição locais.

**Peso padrão: 0.10 (10%)**

Este valor é **calculado automaticamente** como a média das 9 sub-dimensões do Brazil Fit Score. Não deve ser editado diretamente.

---

## Brazil Fit Score

O Brazil Fit Score é uma **média aritmética simples** das 9 sub-dimensões brasileiras:

```
BrazilFit = (brazilPixNeed + brazilWhatsappFit + brazilPaymentLocal
           + brazilSmbBehavior + brazilLanguageFit + brazilCulturalFit
           + brazilRegulatory + brazilTicketFit + brazilAcquisition) / 9
```

**Implementação:**
```typescript
export function calculateBrazilFit(opportunity: Partial<Opportunity>): number {
  const keys = [
    "brazilPixNeed", "brazilWhatsappFit", "brazilPaymentLocal",
    "brazilSmbBehavior", "brazilLanguageFit", "brazilCulturalFit",
    "brazilRegulatory", "brazilTicketFit", "brazilAcquisition",
  ];
  const sum = keys.reduce((acc, k) => acc + ((opportunity as any)[k] ?? 0), 0);
  return Math.round((sum / keys.length) * 10) / 10;
}
```

### Sub-dimensões do Brazil Fit

| Sub-dimensão | Chave | O que avalia |
|---|---|---|
| Necessidade de PIX | `brazilPixNeed` | A solução se beneficia de pagamentos instantâneos via PIX? Cobranças automáticas, split de pagamento, cashback |
| Fit com WhatsApp | `brazilWhatsappFit` | WhatsApp é um canal natural de onboarding, suporte ou distribuição? Notificações, templates, bots |
| Pagamento Local | `brazilPaymentLocal` | Suporte a boleto, parcelamento, cartões nacionais, gateways BR (Stripe, Asaas, PagSeguro)? |
| Comportamento PME | `brazilSmbBehavior` | Alinhado com a realidade das PMEs brasileiras? Baixa formalização, Excel ainda predominante, decisão pelo dono |
| Adaptação Idioma | `brazilLanguageFit` | A solução em PT-BR representa vantagem competitiva clara? Jargões locais, tom, UX localizada |
| Adaptação Cultural | `brazilCulturalFit` | Respeita nuances culturais? Relacionamentos pessoais, jeitinho, contexto de negócio BR |
| Regulatório/Fiscal | `brazilRegulatory` | Lida bem com LGPD, NF-e, MEI, eSocial, complexidade fiscal BR? Pode ser diferencial ou barreira |
| Ticket Plausível | `brazilTicketFit` | O pricing proposto é adequado ao poder aquisitivo e benchmarks do mercado BR? |
| Canal de Aquisição BR | `brazilAcquisition` | Há canais de aquisição viáveis no Brasil? Grupos de WhatsApp, comunidades locais, influenciadores, SEO em PT |

---

## Limiares de Recomendação

```typescript
export function getRecommendation(totalScore: number): string {
  if (totalScore >= 7.0) return "build_now";   // Construa agora
  if (totalScore >= 4.5) return "monitor";      // Monitore
  return "discard";                             // Descarte
}
```

| Score | Recomendação | Cor | Significado |
|-------|-------------|-----|-------------|
| ≥ 7.0 | `build_now` | Verde | Oportunidade validada com múltiplos sinais fortes. Execute agora. |
| 4.5 – 6.9 | `monitor` | Amarelo | Potencial existe, mas há incertezas. Acompanhe o mercado por 30–90 dias. |
| < 4.5 | `discard` | Vermelho | Sinal fraco, mercado saturado ou viabilidade baixa. Foque em outras oportunidades. |

---

## Como Recalibrar os Pesos

### Via Interface (recomendado)

1. Acesse **Configurações** no menu lateral
2. Ajuste os sliders de cada dimensão
3. O indicador de **soma total** mostra se os pesos estão balanceados (alvo: 1.0)
4. Clique em **Recalcular Scores** para aplicar

> Os pesos não precisam somar exatamente 1.0 para funcionar — o sistema aceita qualquer valor. Mas scores acima de 10 ou abaixo de 1 podem ocorrer se os pesos forem muito altos.

### Via API

```bash
# Atualizar peso de uma dimensão
curl -X PATCH http://localhost:5000/api/score-weights/painIntensity \
  -H "Content-Type: application/json" \
  -d '{"weight": 0.20}'

# Recalcular todas as oportunidades com os pesos atuais
curl -X POST http://localhost:5000/api/recalculate-scores

# Restaurar pesos padrão
curl -X POST http://localhost:5000/api/score-weights/reset
```

### Pesos sugeridos por perfil de founder

| Perfil | Ajuste sugerido |
|--------|----------------|
| Founder técnico solo | ↑ `mvpSimplicity` (0.15), ↓ `distributionEase` (0.08) |
| Founder com rede de vendas | ↑ `distributionEase` (0.15), ↓ `mvpSimplicity` (0.07) |
| Foco em mercado regulado | ↑ `implementationRisk` (0.12), ↑ `brazilFit` (0.15) |
| Foco em consumer/PME BR | ↑ `brazilFit` (0.20), ↑ `willingnessToPay` (0.18) |

---

## Transparência e Explicabilidade

Cada requisição a `GET /api/opportunities/:id` retorna o campo `scoreBreakdown`:

```json
{
  "totalScore": 7.4,
  "scoreBreakdown": [
    { "dimension": "painIntensity", "value": 8, "weight": 0.15, "weightedScore": 1.2 },
    { "dimension": "willingnessToPay", "value": 7, "weight": 0.15, "weightedScore": 1.05 },
    ...
  ]
}
```

Isso permite ao frontend renderizar o gráfico de barras no dossier mostrando exatamente como cada dimensão contribuiu para o score final.

---

## Casos de Borda e Considerações

**Dimensões com valor nulo:** Se um campo não for preenchido, o sistema assume valor padrão `5` (neutro). Isso garante que oportunidades incompletas não sejam penalizadas injustamente, mas também não inflacionem o score.

**Peso zero:** Qualquer dimensão pode ter peso 0, efetivamente removendo-a do cálculo. Útil para founders que querem ignorar saturação competitiva, por exemplo.

**Pesos não somam 1.0:** O sistema funciona normalmente, mas o score máximo possível deixa de ser 10. Para manter a escala 1–10, recomenda-se manter a soma dos pesos em 1.0 ou usar o botão "Restaurar Padrão".

**Brazil Fit vs. dimensões manuais:** O campo `brazilFit` na tabela de oportunidades é sempre sobrescrito pela função `calculateBrazilFit()` durante a criação e atualização. Editar diretamente a sub-dimensão (ex: `brazilPixNeed`) é a forma correta de ajustar o Brazil Fit.

**Recalcular vs. salvar:** Alterar um peso via API não recalcula scores automaticamente. É necessário chamar `POST /api/recalculate-scores` explicitamente após atualizar os pesos.
