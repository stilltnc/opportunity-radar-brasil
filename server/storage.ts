import {
  type Source, type InsertSource, sources,
  type RawSignal, type InsertRawSignal, rawSignals,
  type ExtractedPain, type InsertExtractedPain, extractedPains,
  type Opportunity, type InsertOpportunity, opportunities,
  type Evidence, type InsertEvidence, evidences,
  type Competitor, type InsertCompetitor, competitors,
  type ScoreWeight, type InsertScoreWeight, scoreWeights,
  getEffectiveStatus,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, like, and, or } from "drizzle-orm";
import { DEFAULT_WEIGHTS } from "./scoring.js";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite);

export interface IStorage {
  // Sources
  getSources(): Source[];
  getSource(id: number): Source | undefined;
  createSource(data: InsertSource): Source;
  updateSource(id: number, data: Partial<InsertSource>): Source | undefined;

  // Opportunities
  getOpportunities(filters?: {
    category?: string;
    effectiveStatus?: string; // filters on userDecision ?? recommendation
    minScore?: number;
    search?: string;
  }): Opportunity[];
  getOpportunity(id: number): Opportunity | undefined;
  createOpportunity(data: InsertOpportunity): Opportunity;
  updateOpportunity(id: number, data: Partial<InsertOpportunity>): Opportunity | undefined;
  deleteOpportunity(id: number): void;

  // Evidence
  getEvidencesByOpportunity(opportunityId: number): Evidence[];
  createEvidence(data: InsertEvidence): Evidence;

  // Competitors
  getCompetitorsByOpportunity(opportunityId: number): Competitor[];
  createCompetitor(data: InsertCompetitor): Competitor;

  // Score Weights
  getScoreWeights(): ScoreWeight[];
  updateScoreWeight(dimension: string, weight: number): ScoreWeight | undefined;
  resetScoreWeights(): void;

  // Stats
  getStats(): {
    totalOpportunities: number;
    buildNow: number;
    monitor: number;
    discard: number;
    avgScore: number;
    topCategory: string;
    totalSignals: number;
    activeSources: number;
    // Breakdown by source (recommendation vs userDecision)
    autoRecommendation: { build_now: number; monitor: number; discard: number };
    userOverrides: number;
  };
}

export class DatabaseStorage implements IStorage {
  // ─── Sources ───
  getSources(): Source[] {
    return db.select().from(sources).all();
  }

  getSource(id: number): Source | undefined {
    return db.select().from(sources).where(eq(sources.id, id)).get();
  }

  createSource(data: InsertSource): Source {
    return db.insert(sources).values(data).returning().get();
  }

  updateSource(id: number, data: Partial<InsertSource>): Source | undefined {
    return db.update(sources).set(data).where(eq(sources.id, id)).returning().get();
  }

  // ─── Opportunities ───
  getOpportunities(filters?: {
    category?: string;
    effectiveStatus?: string;
    minScore?: number;
    search?: string;
  }): Opportunity[] {
    const conditions = [];

    if (filters?.category) {
      conditions.push(eq(opportunities.category, filters.category));
    }
    if (filters?.search) {
      conditions.push(
        or(
          like(opportunities.title, `%${filters.search}%`),
          like(opportunities.corePain, `%${filters.search}%`),
          like(opportunities.icp, `%${filters.search}%`)
        )
      );
    }

    let query = db.select().from(opportunities);
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    let results = (query as any).orderBy(desc(opportunities.totalScore)).all() as Opportunity[];

    // Filter by effective status (userDecision ?? recommendation) in application layer
    if (filters?.effectiveStatus) {
      results = results.filter(o => getEffectiveStatus(o) === filters.effectiveStatus);
    }

    if (filters?.minScore) {
      results = results.filter(o => o.totalScore >= filters.minScore!);
    }

    return results;
  }

  getOpportunity(id: number): Opportunity | undefined {
    return db.select().from(opportunities).where(eq(opportunities.id, id)).get();
  }

  createOpportunity(data: InsertOpportunity): Opportunity {
    return db.insert(opportunities).values(data).returning().get();
  }

  updateOpportunity(id: number, data: Partial<InsertOpportunity>): Opportunity | undefined {
    const updated = { ...data, updatedAt: new Date().toISOString() };
    return db.update(opportunities).set(updated).where(eq(opportunities.id, id)).returning().get();
  }

  deleteOpportunity(id: number): void {
    db.delete(evidences).where(eq(evidences.opportunityId, id)).run();
    db.delete(competitors).where(eq(competitors.opportunityId, id)).run();
    db.delete(opportunities).where(eq(opportunities.id, id)).run();
  }

  // ─── Evidence ───
  getEvidencesByOpportunity(opportunityId: number): Evidence[] {
    return db.select().from(evidences).where(eq(evidences.opportunityId, opportunityId)).all();
  }

  createEvidence(data: InsertEvidence): Evidence {
    return db.insert(evidences).values(data).returning().get();
  }

  // ─── Competitors ───
  getCompetitorsByOpportunity(opportunityId: number): Competitor[] {
    return db.select().from(competitors).where(eq(competitors.opportunityId, opportunityId)).all();
  }

  createCompetitor(data: InsertCompetitor): Competitor {
    return db.insert(competitors).values(data).returning().get();
  }

  // ─── Score Weights ───
  getScoreWeights(): ScoreWeight[] {
    return db.select().from(scoreWeights).all();
  }

  updateScoreWeight(dimension: string, weight: number): ScoreWeight | undefined {
    return db
      .update(scoreWeights)
      .set({ weight })
      .where(eq(scoreWeights.dimension, dimension))
      .returning()
      .get();
  }

  resetScoreWeights(): void {
    for (const [dim, w] of Object.entries(DEFAULT_WEIGHTS)) {
      db.update(scoreWeights)
        .set({ weight: w })
        .where(eq(scoreWeights.dimension, dim))
        .run();
    }
  }

  // ─── Stats ───
  getStats() {
    const all = db.select().from(opportunities).all();
    const totalOpportunities = all.length;

    // Effective status = userDecision ?? recommendation
    const effective = all.map(o => getEffectiveStatus(o));
    const buildNow = effective.filter(s => s === "build_now").length;
    const monitor = effective.filter(s => s === "monitor").length;
    const discard = effective.filter(s => s === "discard").length;

    const avgScore = totalOpportunities > 0
      ? Math.round((all.reduce((s, o) => s + o.totalScore, 0) / totalOpportunities) * 10) / 10
      : 0;

    // Top category
    const catCounts: Record<string, number> = {};
    for (const o of all) {
      catCounts[o.category] = (catCounts[o.category] || 0) + 1;
    }
    const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

    const totalSignals = all.reduce((s, o) => s + o.signalCount, 0);
    const allSources = db.select().from(sources).all();
    const activeSources = allSources.filter(s => s.status === "active").length;

    // Breakdown: auto recommendation counts
    const autoRecommendation = {
      build_now: all.filter(o => o.recommendation === "build_now").length,
      monitor: all.filter(o => o.recommendation === "monitor").length,
      discard: all.filter(o => o.recommendation === "discard").length,
    };

    // How many have a user override
    const userOverrides = all.filter(o => o.userDecision !== null).length;

    return {
      totalOpportunities, buildNow, monitor, discard,
      avgScore, topCategory, totalSignals, activeSources,
      autoRecommendation, userOverrides,
    };
  }
}

export const storage = new DatabaseStorage();
