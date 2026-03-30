/**
 * Testes do Scoring Engine — Opportunity Radar Brasil
 *
 * Rodar: npx tsx tests/scoring.test.ts
 *
 * Cobertura:
 * - Grupo 1: Cálculo do score total
 * - Grupo 2: Brazil Fit Score
 * - Grupo 3: Recomendação por threshold
 * - Grupo 4: Pesos e recalibração
 * - Grupo 5: getEffectiveStatus (recommendation vs userDecision)
 * - Grupo 6: Integridade numérica
 */

import {
  calculateScore,
  calculateBrazilFit,
  getRecommendation,
  weightsFromDb,
  DEFAULT_WEIGHTS,
} from "../server/scoring";

import { getEffectiveStatus } from "../shared/schema";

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

function assertApprox(actual: number, expected: number, tolerance: number, message: string) {
  assert(Math.abs(actual - expected) <= tolerance, `${message} (esperado ~${expected}, obteve ${actual})`);
}

// ════════════════════════════════════════════════════════
// Grupo 1: Cálculo do score total
// ════════════════════════════════════════════════════════
console.log("\n═══ Grupo 1: Cálculo do score total ═══");

console.log("\n📐 1.1: Soma dos pesos padrão = 1.0");
const weightSum = Object.values(DEFAULT_WEIGHTS).reduce((s, w) => s + w, 0);
assertApprox(weightSum, 1.0, 0.001, "Soma dos pesos deve ser 1.0");

console.log("\n📐 1.2: Score com todas as dimensões = 5");
const midOpp: any = {
  painIntensity: 5, painFrequency: 5, urgency: 5, willingnessToPay: 5,
  distributionEase: 5, icpClarity: 5, mvpSimplicity: 5, implementationRisk: 5,
  competitiveSaturation: 5, brazilFit: 5,
};
const midResult = calculateScore(midOpp, DEFAULT_WEIGHTS);
assertApprox(midResult.totalScore, 5.0, 0.1, "Score médio deve ser ~5.0");
assert(midResult.breakdown.length === 10, "Breakdown deve ter 10 dimensões");

console.log("\n📐 1.3: Score máximo (todas = 10)");
const maxOpp: any = {
  painIntensity: 10, painFrequency: 10, urgency: 10, willingnessToPay: 10,
  distributionEase: 10, icpClarity: 10, mvpSimplicity: 10, implementationRisk: 10,
  competitiveSaturation: 10, brazilFit: 10,
};
const maxResult = calculateScore(maxOpp, DEFAULT_WEIGHTS);
assertApprox(maxResult.totalScore, 10.0, 0.1, "Score máximo deve ser ~10.0");

console.log("\n📐 1.4: Score mínimo (todas = 1)");
const minOpp: any = {
  painIntensity: 1, painFrequency: 1, urgency: 1, willingnessToPay: 1,
  distributionEase: 1, icpClarity: 1, mvpSimplicity: 1, implementationRisk: 1,
  competitiveSaturation: 1, brazilFit: 1,
};
const minResult = calculateScore(minOpp, DEFAULT_WEIGHTS);
assertApprox(minResult.totalScore, 1.0, 0.1, "Score mínimo deve ser ~1.0");

console.log("\n📐 1.5: Fallback para 5 quando valor faltante");
const partialOpp: any = { painIntensity: 10 };
const partialResult = calculateScore(partialOpp, DEFAULT_WEIGHTS);
assertApprox(partialResult.totalScore, 5.75, 0.1, "Score parcial com fallback deve ser ~5.75");

console.log("\n📐 1.6: Cálculo manual verificado");
const manualOpp: any = {
  painIntensity: 8, painFrequency: 9, urgency: 6, willingnessToPay: 7,
  distributionEase: 8, icpClarity: 9, mvpSimplicity: 7, implementationRisk: 8,
  competitiveSaturation: 6, brazilFit: 8,
};
const manualResult = calculateScore(manualOpp, DEFAULT_WEIGHTS);
assertApprox(manualResult.totalScore, 7.6, 0.1, "Score calculado manualmente deve ser ~7.6");

console.log("\n📐 1.7: Breakdown contém dados corretos");
const breakdownPI = manualResult.breakdown.find(b => b.dimension === "painIntensity");
assert(breakdownPI !== undefined, "Breakdown deve conter painIntensity");
assert(breakdownPI!.value === 8, "painIntensity value = 8");
assert(breakdownPI!.weight === 0.15, "painIntensity weight = 0.15");
assertApprox(breakdownPI!.weightedScore, 1.2, 0.01, "painIntensity weighted = 1.2");

// ════════════════════════════════════════════════════════
// Grupo 2: Brazil Fit Score
// ════════════════════════════════════════════════════════
console.log("\n═══ Grupo 2: Brazil Fit Score ═══");

console.log("\n📐 2.1: Brazil Fit com 9 sub-dimensões");
const brOpp: any = {
  brazilPixNeed: 10, brazilWhatsappFit: 10, brazilPaymentLocal: 10,
  brazilSmbBehavior: 10, brazilLanguageFit: 10, brazilCulturalFit: 10,
  brazilRegulatory: 7, brazilTicketFit: 9, brazilAcquisition: 8,
};
const brFit = calculateBrazilFit(brOpp);
assertApprox(brFit, 9.3, 0.1, "Brazil Fit deve ser ~9.3");

console.log("\n📐 2.2: Brazil Fit com valores parciais");
const brPartialFit = calculateBrazilFit({ brazilPixNeed: 10, brazilWhatsappFit: 8 } as any);
assertApprox(brPartialFit, 9.0, 0.1, "Brazil Fit parcial deve ser ~9.0");

console.log("\n📐 2.3: Brazil Fit sem valores = fallback 5");
assert(calculateBrazilFit({} as any) === 5, "Brazil Fit vazio deve ser 5");

// ════════════════════════════════════════════════════════
// Grupo 3: Recomendação por threshold
// ════════════════════════════════════════════════════════
console.log("\n═══ Grupo 3: Recomendação por threshold ═══");

assert(getRecommendation(8.5) === "build_now", "8.5 → build_now");
assert(getRecommendation(7.0) === "build_now", "7.0 → build_now (fronteira)");
assert(getRecommendation(6.9) === "monitor", "6.9 → monitor");
assert(getRecommendation(4.5) === "monitor", "4.5 → monitor (fronteira)");
assert(getRecommendation(4.4) === "discard", "4.4 → discard");
assert(getRecommendation(1.0) === "discard", "1.0 → discard");
assert(getRecommendation(10.0) === "build_now", "10.0 → build_now");
assert(getRecommendation(0) === "discard", "0.0 → discard");

// ════════════════════════════════════════════════════════
// Grupo 4: Pesos e recalibração
// ════════════════════════════════════════════════════════
console.log("\n═══ Grupo 4: Pesos e recalibração ═══");

console.log("\n📐 4.1: weightsFromDb mescla com defaults");
const dbWeights = [
  { id: 1, dimension: "painIntensity", weight: 0.25, label: "Dor", description: "" },
  { id: 2, dimension: "urgency", weight: 0.20, label: "Urgência", description: "" },
];
const merged = weightsFromDb(dbWeights);
assert(merged.painIntensity === 0.25, "painIntensity override = 0.25");
assert(merged.urgency === 0.20, "urgency override = 0.20");
assert(merged.painFrequency === 0.10, "painFrequency mantém default");

console.log("\n📐 4.2: Score muda quando pesos mudam");
const customWeights: Record<string, number> = {
  painIntensity: 0.30, painFrequency: 0.05, urgency: 0.05,
  willingnessToPay: 0.20, distributionEase: 0.10, icpClarity: 0.05,
  mvpSimplicity: 0.05, implementationRisk: 0.05, competitiveSaturation: 0.05,
  brazilFit: 0.10,
};
const customOpp: any = { ...midOpp, painIntensity: 10 };
const customResult = calculateScore(customOpp, customWeights);
assertApprox(customResult.totalScore, 6.5, 0.1, "Score com pesos customizados deve ser ~6.5");

console.log("\n📐 4.3: Recálculo muda recommendation");
// Score com defaults
// With default weights, {painIntensity: 10, rest: 5} = 5.75 → monitor
const recDefault = getRecommendation(calculateScore({ ...midOpp, painIntensity: 10 }, DEFAULT_WEIGHTS).totalScore);
assert(recDefault === "monitor", "Score 5.75 → monitor com defaults");
// With heavy weight on painIntensity (0.50), {painIntensity: 10, rest: 5}: 10*0.50 + 5*0.50 = 7.5 → build_now
const heavyPain = { ...DEFAULT_WEIGHTS, painIntensity: 0.50, painFrequency: 0.05, urgency: 0.05, willingnessToPay: 0.05, distributionEase: 0.05, icpClarity: 0.05, mvpSimplicity: 0.05, implementationRisk: 0.05, competitiveSaturation: 0.05, brazilFit: 0.10 };
const recHeavy = getRecommendation(calculateScore({ ...midOpp, painIntensity: 10 }, heavyPain).totalScore);
assert(recHeavy === "build_now", "Com pesos pesados em dor alta, recommendation vira build_now");

// ════════════════════════════════════════════════════════
// Grupo 5: getEffectiveStatus
// ════════════════════════════════════════════════════════
console.log("\n═══ Grupo 5: getEffectiveStatus (recommendation vs userDecision) ═══");

console.log("\n📐 5.1: Sem userDecision → segue recommendation");
assert(
  getEffectiveStatus({ recommendation: "build_now", userDecision: null }) === "build_now",
  "null userDecision → segue recommendation build_now"
);
assert(
  getEffectiveStatus({ recommendation: "monitor", userDecision: null }) === "monitor",
  "null userDecision → segue recommendation monitor"
);
assert(
  getEffectiveStatus({ recommendation: "discard", userDecision: null }) === "discard",
  "null userDecision → segue recommendation discard"
);

console.log("\n📐 5.2: Com userDecision → override prevale");
assert(
  getEffectiveStatus({ recommendation: "build_now", userDecision: "discard" }) === "discard",
  "build_now + userDecision discard → discard"
);
assert(
  getEffectiveStatus({ recommendation: "discard", userDecision: "build_now" }) === "build_now",
  "discard + userDecision build_now → build_now"
);
assert(
  getEffectiveStatus({ recommendation: "build_now", userDecision: "backlog" }) === "backlog",
  "build_now + userDecision backlog → backlog"
);

console.log("\n📐 5.3: userDecision pode ser qualquer valor válido");
assert(
  getEffectiveStatus({ recommendation: "monitor", userDecision: "backlog" }) === "backlog",
  "monitor + backlog → backlog (valor exclusivo de userDecision)"
);

console.log("\n📐 5.4: Limpar userDecision volta para recommendation");
const opp = { recommendation: "monitor" as const, userDecision: "build_now" as string | null };
assert(getEffectiveStatus(opp) === "build_now", "Com override = build_now");
opp.userDecision = null;
assert(getEffectiveStatus(opp) === "monitor", "Após limpar, volta para monitor");

// ════════════════════════════════════════════════════════
// Grupo 6: Integridade numérica
// ════════════════════════════════════════════════════════
console.log("\n═══ Grupo 6: Integridade numérica ═══");

const weirdResult = calculateScore({ painIntensity: 0, brazilFit: 0 } as any, DEFAULT_WEIGHTS);
assert(!isNaN(weirdResult.totalScore), "Score não é NaN");
assert(isFinite(weirdResult.totalScore), "Score não é Infinity");
assert(weirdResult.totalScore >= 0, "Score >= 0");

const emptyResult = calculateScore({} as any, DEFAULT_WEIGHTS);
assertApprox(emptyResult.totalScore, 5.0, 0.1, "Score vazio (all defaults) = 5.0");

// ═══ Resultado ═══
console.log("\n" + "═".repeat(55));
console.log(`📊 Resultado: ${passed} passaram, ${failed} falharam (${passed + failed} total)`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("✅ Todos os testes passaram!\n");
}
