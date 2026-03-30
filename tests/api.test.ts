/**
 * Testes de integração — API, Seed, Stats
 * Roda contra o servidor local em http://localhost:5000
 *
 * Pré-requisito: npm run dev rodando na porta 5000
 * Rodar: npx tsx tests/api.test.ts
 *
 * Cobertura:
 * - Grupo 1: Seed gera dados válidos
 * - Grupo 2: Stats retornam contagens corretas
 * - Grupo 3: CRUD de oportunidades
 * - Grupo 4: Decisão manual (userDecision)
 * - Grupo 5: Recálculo de scores
 * - Grupo 6: Coerência recommendation vs userDecision
 */

const BASE = "http://localhost:5000/api";

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    passed++;
    console.log(`  ✅ ${message}`);
  } else {
    failed++;
    console.error(`  ❌ FALHOU: ${message}`);
  }
}

async function get(path: string) {
  const res = await fetch(`${BASE}${path}`);
  return res.json();
}

async function patch(path: string, body: any) {
  const res = await fetch(`${BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function post(path: string, body?: any) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

async function run() {
  // ════════════════════════════════════════════════════════
  // Grupo 1: Seed gera dados válidos
  // ════════════════════════════════════════════════════════
  console.log("\n═══ Grupo 1: Seed gera dados válidos ═══");

  const opps: any[] = await get("/opportunities");
  assert(opps.length === 17, `Seed gerou 17 oportunidades (obteve ${opps.length})`);

  for (const o of opps) {
    assert(typeof o.title === "string" && o.title.length > 0, `"${o.title}" tem título`);
    assert(typeof o.totalScore === "number" && o.totalScore > 0, `"${o.title}" tem score > 0`);
    assert(["build_now", "monitor", "discard"].includes(o.recommendation), `"${o.title}" recommendation é válida (${o.recommendation})`);
    assert(o.userDecision === null || typeof o.userDecision === "string", `"${o.title}" userDecision é null ou string`);
    assert(typeof o.brazilFit === "number" && o.brazilFit > 0, `"${o.title}" tem brazilFit > 0`);
  }

  const sources: any[] = await get("/sources");
  assert(sources.length === 10, `Seed gerou 10 fontes (obteve ${sources.length})`);

  const weights: any[] = await get("/score-weights");
  assert(weights.length === 10, `Seed gerou 10 pesos (obteve ${weights.length})`);

  // ════════════════════════════════════════════════════════
  // Grupo 2: Stats retornam contagens corretas
  // ════════════════════════════════════════════════════════
  console.log("\n═══ Grupo 2: Stats retornam contagens corretas ═══");

  const stats: any = await get("/stats");
  assert(stats.totalOpportunities === 17, `Total = 17 (obteve ${stats.totalOpportunities})`);
  assert(stats.buildNow + stats.monitor + stats.discard <= 17, "Soma dos status efetivos <= total");
  assert(typeof stats.avgScore === "number" && stats.avgScore > 0, `Avg score > 0 (${stats.avgScore})`);
  assert(typeof stats.autoRecommendation === "object", "autoRecommendation presente");
  assert(
    stats.autoRecommendation.build_now + stats.autoRecommendation.monitor + stats.autoRecommendation.discard === 17,
    "Auto recommendation soma = 17"
  );
  assert(stats.userOverrides === 2, `2 user overrides (obteve ${stats.userOverrides})`);
  assert(stats.activeSources === 8, `8 fontes ativas (obteve ${stats.activeSources})`);

  // Effective vs auto should differ because of overrides
  // Barbearia: auto=build_now, user=backlog → loses 1 from buildNow
  assert(
    stats.buildNow <= stats.autoRecommendation.build_now,
    `Effective buildNow (${stats.buildNow}) <= auto (${stats.autoRecommendation.build_now}) due to overrides`
  );

  // ════════════════════════════════════════════════════════
  // Grupo 3: CRUD de oportunidades
  // ════════════════════════════════════════════════════════
  console.log("\n═══ Grupo 3: API CRUD ═══");

  // Get single opportunity
  const opp1: any = await get("/opportunities/1");
  assert(opp1.id === 1, "GET /opportunities/1 retorna id=1");
  assert(Array.isArray(opp1.evidences), "Detalhe inclui evidences");
  assert(Array.isArray(opp1.competitors), "Detalhe inclui competitors");
  assert(Array.isArray(opp1.scoreBreakdown), "Detalhe inclui scoreBreakdown");
  assert(opp1.scoreBreakdown.length === 10, "Score breakdown tem 10 dimensões");

  // Get filtered
  const filtered: any[] = await get("/opportunities?category=Financeiro");
  assert(filtered.length > 0, "Filtro por categoria retorna resultados");
  assert(filtered.every((o: any) => o.category === "Financeiro"), "Todos filtrados são Financeiro");

  // ════════════════════════════════════════════════════════
  // Grupo 4: Decisão manual (userDecision)
  // ════════════════════════════════════════════════════════
  console.log("\n═══ Grupo 4: Decisão manual (userDecision) ═══");

  // Pick an opportunity with no override
  const noOverride = opps.find((o: any) => o.userDecision === null);
  assert(noOverride !== undefined, "Existe opp sem override");

  // Set a user decision
  const afterSet: any = await patch(`/opportunities/${noOverride.id}/decision`, { userDecision: "discard" });
  assert(afterSet.userDecision === "discard", "userDecision setada para discard");
  assert(afterSet.recommendation === noOverride.recommendation, "recommendation NÃO mudou após setar userDecision");
  assert(afterSet.totalScore === noOverride.totalScore, "totalScore NÃO mudou após setar userDecision");

  // Clear user decision
  const afterClear: any = await patch(`/opportunities/${noOverride.id}/decision`, { userDecision: null });
  assert(afterClear.userDecision === null, "userDecision limpa = null");
  assert(afterClear.recommendation === noOverride.recommendation, "recommendation inalterada após limpar");

  // ════════════════════════════════════════════════════════
  // Grupo 5: Recálculo de scores
  // ════════════════════════════════════════════════════════
  console.log("\n═══ Grupo 5: Recálculo de scores ═══");

  // Save original scores
  const beforeRecalc: any[] = await get("/opportunities");
  const origScores = new Map(beforeRecalc.map((o: any) => [o.id, o.totalScore]));

  // Set barbearia override before recalc
  const barbearia = opps.find((o: any) => o.slug === "agendador-barbearias");
  if (barbearia) {
    await patch(`/opportunities/${barbearia.id}/decision`, { userDecision: "backlog" });
  }

  // Recalculate
  const recalcResult: any = await post("/recalculate-scores");
  assert(recalcResult.updated === 17, `Recalculated 17 (obteve ${recalcResult.updated})`);

  // Scores should be the same (weights didn't change)
  const afterRecalc: any[] = await get("/opportunities");
  let scoresMatch = true;
  for (const o of afterRecalc) {
    if (Math.abs(o.totalScore - (origScores.get(o.id) || 0)) > 0.1) {
      scoresMatch = false;
    }
  }
  assert(scoresMatch, "Scores inalterados quando pesos não mudam");

  // Verify userDecision survives recalculation
  if (barbearia) {
    const afterRecalcBarb: any = await get(`/opportunities/${barbearia.id}`);
    assert(afterRecalcBarb.userDecision === "backlog", "userDecision sobrevive ao recálculo");
  }

  // ════════════════════════════════════════════════════════
  // Grupo 6: Coerência recommendation vs userDecision
  // ════════════════════════════════════════════════════════
  console.log("\n═══ Grupo 6: Coerência recommendation vs userDecision ═══");

  const allFinal: any[] = await get("/opportunities");
  for (const o of allFinal) {
    // recommendation must always be one of the auto values
    assert(
      ["build_now", "monitor", "discard"].includes(o.recommendation),
      `"${o.title}" recommendation é auto-calculada (${o.recommendation})`
    );

    // userDecision must be null or a valid value
    assert(
      o.userDecision === null || ["build_now", "monitor", "discard", "backlog"].includes(o.userDecision),
      `"${o.title}" userDecision é válida (${o.userDecision})`
    );

    // recommendation should be consistent with score
    if (o.totalScore >= 7.0) {
      assert(o.recommendation === "build_now", `"${o.title}" score ${o.totalScore} → build_now`);
    } else if (o.totalScore >= 4.5) {
      assert(o.recommendation === "monitor", `"${o.title}" score ${o.totalScore} → monitor`);
    } else {
      assert(o.recommendation === "discard", `"${o.title}" score ${o.totalScore} → discard`);
    }
  }

  // ═══ Resultado ═══
  console.log("\n" + "═".repeat(55));
  console.log(`📊 Resultado: ${passed} passaram, ${failed} falharam (${passed + failed} total)`);
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("✅ Todos os testes passaram!\n");
  }
}

run().catch((e) => {
  console.error("❌ Erro fatal:", e.message);
  console.error("   Certifique-se que o servidor está rodando: npm run dev");
  process.exit(1);
});
