import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─── Sources / Connectors ───
export const sources = sqliteTable("sources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type").notNull(), // reddit, producthunt, twitter, g2, appstore, manual, etc.
  status: text("status").notNull().default("active"), // active, inactive, error
  description: text("description"),
  lastFetchedAt: text("last_fetched_at"),
  signalCount: integer("signal_count").notNull().default(0),
  config: text("config"), // JSON config for the connector
});

// ─── Raw Signals ───
export const rawSignals = sqliteTable("raw_signals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sourceId: integer("source_id").notNull(),
  sourceUrl: text("source_url"),
  title: text("title"),
  content: text("content").notNull(),
  author: text("author"),
  createdAt: text("created_at").notNull(),
  metadata: text("metadata"), // JSON
});

// ─── Extracted Pains ───
export const extractedPains = sqliteTable("extracted_pains", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  signalId: integer("signal_id").notNull(),
  painStatement: text("pain_statement").notNull(),
  category: text("category"),
  intensity: real("intensity"), // 1-10
  frequency: real("frequency"), // 1-10
  snippet: text("snippet"),
});

// ─── Opportunities ───
//
// MODELAGEM recommendation vs userDecision:
//   recommendation  = calculada automaticamente pelo scoring engine
//                     Valores: build_now | monitor | discard
//                     Nunca é alterada manualmente pelo usuário.
//
//   userDecision    = decisão manual do usuário sobre esta oportunidade.
//                     Valores: null (sem decisão) | build_now | monitor | discard | backlog
//                     Override: quando não-null, tem precedência sobre recommendation na UI.
//
//   effectiveStatus (virtual, não persistido) = userDecision ?? recommendation
//                     É o que a UI mostra como "status efetivo" da oportunidade.
//
export const opportunities = sqliteTable("opportunities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  slug: text("slug").notNull(),
  category: text("category").notNull(),

  // Recommendation automática (calculada pelo scoring engine)
  recommendation: text("recommendation").notNull().default("monitor"),

  // Decisão manual do usuário (override opcional)
  userDecision: text("user_decision"), // null = sem decisão manual

  corePain: text("core_pain").notNull(),
  icp: text("icp").notNull(), // ideal customer profile

  // Score dimensions (1-10)
  painFrequency: real("pain_frequency").notNull().default(5),
  painIntensity: real("pain_intensity").notNull().default(5),
  urgency: real("urgency").notNull().default(5),
  willingnessToPay: real("willingness_to_pay").notNull().default(5),
  distributionEase: real("distribution_ease").notNull().default(5),
  icpClarity: real("icp_clarity").notNull().default(5),
  mvpSimplicity: real("mvp_simplicity").notNull().default(5),
  implementationRisk: real("implementation_risk").notNull().default(5),
  competitiveSaturation: real("competitive_saturation").notNull().default(5),
  brazilFit: real("brazil_fit").notNull().default(5),

  totalScore: real("total_score").notNull().default(0),
  signalCount: integer("signal_count").notNull().default(0),

  // Brazil Fit sub-scores
  brazilPixNeed: real("brazil_pix_need").default(5),
  brazilWhatsappFit: real("brazil_whatsapp_fit").default(5),
  brazilPaymentLocal: real("brazil_payment_local").default(5),
  brazilSmbBehavior: real("brazil_smb_behavior").default(5),
  brazilLanguageFit: real("brazil_language_fit").default(5),
  brazilCulturalFit: real("brazil_cultural_fit").default(5),
  brazilRegulatory: real("brazil_regulatory").default(5),
  brazilTicketFit: real("brazil_ticket_fit").default(5),
  brazilAcquisition: real("brazil_acquisition").default(5),

  // MVP details
  mvp7days: text("mvp_7days"),
  mvp30days: text("mvp_30days"),
  differentiationAngle: text("differentiation_angle"),
  initialChannel: text("initial_channel"),
  suggestedPricing: text("suggested_pricing"),
  mainRisk: text("main_risk"),

  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ─── Opportunity Evidence ───
export const evidences = sqliteTable("evidences", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  opportunityId: integer("opportunity_id").notNull(),
  sourceType: text("source_type").notNull(),
  content: text("content").notNull(),
  url: text("url"),
  author: text("author"),
  upvotes: integer("upvotes").default(0),
  date: text("date"),
  sentiment: text("sentiment"),
});

// ─── Competitors ───
export const competitors = sqliteTable("competitors", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  opportunityId: integer("opportunity_id").notNull(),
  name: text("name").notNull(),
  url: text("url"),
  description: text("description"),
  pricing: text("pricing"),
  weaknesses: text("weaknesses"),
  marketShare: text("market_share"),
});

// ─── Score Weights ───
export const scoreWeights = sqliteTable("score_weights", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  dimension: text("dimension").notNull().unique(),
  weight: real("weight").notNull(),
  label: text("label").notNull(),
  description: text("description"),
});

// ─── Insert schemas ───
export const insertSourceSchema = createInsertSchema(sources).omit({ id: true });
export const insertRawSignalSchema = createInsertSchema(rawSignals).omit({ id: true });
export const insertExtractedPainSchema = createInsertSchema(extractedPains).omit({ id: true });
export const insertOpportunitySchema = createInsertSchema(opportunities).omit({ id: true, totalScore: true });
export const insertEvidenceSchema = createInsertSchema(evidences).omit({ id: true });
export const insertCompetitorSchema = createInsertSchema(competitors).omit({ id: true });
export const insertScoreWeightSchema = createInsertSchema(scoreWeights).omit({ id: true });

// ─── Types ───
export type Source = typeof sources.$inferSelect;
export type InsertSource = z.infer<typeof insertSourceSchema>;
export type RawSignal = typeof rawSignals.$inferSelect;
export type InsertRawSignal = z.infer<typeof insertRawSignalSchema>;
export type ExtractedPain = typeof extractedPains.$inferSelect;
export type InsertExtractedPain = z.infer<typeof insertExtractedPainSchema>;
export type Opportunity = typeof opportunities.$inferSelect;
export type InsertOpportunity = z.infer<typeof insertOpportunitySchema>;
export type Evidence = typeof evidences.$inferSelect;
export type InsertEvidence = z.infer<typeof insertEvidenceSchema>;
export type Competitor = typeof competitors.$inferSelect;
export type InsertCompetitor = z.infer<typeof insertCompetitorSchema>;
export type ScoreWeight = typeof scoreWeights.$inferSelect;
export type InsertScoreWeight = z.infer<typeof insertScoreWeightSchema>;

// ─── Helper: effective status (recommendation with optional user override) ───
export function getEffectiveStatus(opp: Pick<Opportunity, "recommendation" | "userDecision">): string {
  return opp.userDecision ?? opp.recommendation;
}

// ─── Score dimensions (for frontend display) ───
export const SCORE_DIMENSIONS = [
  { key: "painIntensity", label: "Intensidade da Dor", description: "Quão forte é a dor sentida pelo público-alvo" },
  { key: "painFrequency", label: "Frequência", description: "Com que frequência o problema aparece" },
  { key: "urgency", label: "Urgência", description: "Quão urgente é resolver o problema" },
  { key: "willingnessToPay", label: "Disposição a Pagar", description: "Sinais de que o público pagaria por uma solução" },
  { key: "distributionEase", label: "Facilidade de Distribuição", description: "Quão fácil é alcançar os primeiros clientes" },
  { key: "icpClarity", label: "Clareza do ICP", description: "Quão bem definido é o perfil do cliente ideal" },
  { key: "mvpSimplicity", label: "Simplicidade do MVP", description: "Quão simples é construir um MVP funcional" },
  { key: "implementationRisk", label: "Risco de Implementação", description: "Riscos técnicos ou operacionais (invertido: 10 = baixo risco)" },
  { key: "competitiveSaturation", label: "Saturação Competitiva", description: "Nível de competição (invertido: 10 = pouca competição)" },
  { key: "brazilFit", label: "Aderência Brasil", description: "Compatibilidade com o mercado brasileiro" },
] as const;

export const BRAZIL_FIT_DIMENSIONS = [
  { key: "brazilPixNeed", label: "Necessidade de PIX" },
  { key: "brazilWhatsappFit", label: "Fit com WhatsApp" },
  { key: "brazilPaymentLocal", label: "Pagamento Local" },
  { key: "brazilSmbBehavior", label: "Comportamento PME" },
  { key: "brazilLanguageFit", label: "Adaptação Idioma" },
  { key: "brazilCulturalFit", label: "Adaptação Cultural" },
  { key: "brazilRegulatory", label: "Regulatório/Fiscal" },
  { key: "brazilTicketFit", label: "Ticket Plausível" },
  { key: "brazilAcquisition", label: "Canal de Aquisição BR" },
] as const;

export const CATEGORIES = [
  "Produtividade",
  "Automação",
  "Financeiro",
  "Marketing",
  "Vendas",
  "Educação",
  "Saúde",
  "E-commerce",
  "RH / People",
  "Comunicação",
  "DevTools",
  "IA / Agentes",
  "Operações",
  "Jurídico",
  "Criadores de Conteúdo",
  "Outro",
] as const;

export const RECOMMENDATION_VALUES = ["build_now", "monitor", "discard"] as const;
export const USER_DECISION_VALUES = ["build_now", "monitor", "discard", "backlog"] as const;
