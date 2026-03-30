import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage.js";
import { calculateScore, calculateBrazilFit, getRecommendation, weightsFromDb } from "./scoring.js";
import { seed } from "./seed.js";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Seed on startup
  seed();

  // ─── Stats ───
  app.get("/api/stats", (_req, res) => {
    const stats = storage.getStats();
    res.json(stats);
  });

  // ─── Sources ───
  app.get("/api/sources", (_req, res) => {
    const sources = storage.getSources();
    res.json(sources);
  });

  app.patch("/api/sources/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const updated = storage.updateSource(id, req.body);
    if (!updated) return res.status(404).json({ error: "Source not found" });
    res.json(updated);
  });

  // ─── Opportunities ───
  app.get("/api/opportunities", (req, res) => {
    const { category, effectiveStatus, minScore, search } = req.query;
    const opportunities = storage.getOpportunities({
      category: category as string | undefined,
      effectiveStatus: effectiveStatus as string | undefined,
      minScore: minScore ? parseFloat(minScore as string) : undefined,
      search: search as string | undefined,
    });
    res.json(opportunities);
  });

  app.get("/api/opportunities/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const opp = storage.getOpportunity(id);
    if (!opp) return res.status(404).json({ error: "Opportunity not found" });

    const evs = storage.getEvidencesByOpportunity(id);
    const comps = storage.getCompetitorsByOpportunity(id);
    const weights = weightsFromDb(storage.getScoreWeights());
    const { breakdown } = calculateScore(opp, weights);

    res.json({
      ...opp,
      evidences: evs,
      competitors: comps,
      scoreBreakdown: breakdown,
    });
  });

  app.post("/api/opportunities", (req, res) => {
    try {
      const data = req.body;
      const brazilFit = calculateBrazilFit(data);
      const weights = weightsFromDb(storage.getScoreWeights());
      const { totalScore } = calculateScore({ ...data, brazilFit }, weights);
      const recommendation = getRecommendation(totalScore);

      const now = new Date().toISOString();
      const opp = storage.createOpportunity({
        ...data,
        brazilFit,
        totalScore,
        recommendation,
        userDecision: data.userDecision ?? null,
        createdAt: now,
        updatedAt: now,
      });
      res.status(201).json(opp);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.patch("/api/opportunities/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const data = req.body;

    const existing = storage.getOpportunity(id);
    if (!existing) return res.status(404).json({ error: "Opportunity not found" });

    // If score dimensions changed, recalculate recommendation
    const merged = { ...existing, ...data };
    const brazilFit = calculateBrazilFit(merged);
    const weights = weightsFromDb(storage.getScoreWeights());
    const { totalScore } = calculateScore({ ...merged, brazilFit }, weights);
    const recommendation = getRecommendation(totalScore);

    // userDecision is updated ONLY if explicitly sent in the request body
    // Sending userDecision: null clears the manual override
    const updatePayload: any = {
      ...data,
      brazilFit,
      totalScore,
      recommendation, // always recalculated
    };

    // Only set userDecision if the key was explicitly present in the request
    if ("userDecision" in data) {
      updatePayload.userDecision = data.userDecision;
    }

    const updated = storage.updateOpportunity(id, updatePayload);
    res.json(updated);
  });

  app.delete("/api/opportunities/:id", (req, res) => {
    const id = parseInt(req.params.id);
    storage.deleteOpportunity(id);
    res.status(204).send();
  });

  // ─── User Decision (dedicated endpoint for clarity) ───
  app.patch("/api/opportunities/:id/decision", (req, res) => {
    const id = parseInt(req.params.id);
    const { userDecision } = req.body; // "build_now" | "monitor" | "discard" | "backlog" | null

    const existing = storage.getOpportunity(id);
    if (!existing) return res.status(404).json({ error: "Opportunity not found" });

    const updated = storage.updateOpportunity(id, { userDecision });
    res.json(updated);
  });

  // ─── Evidence ───
  app.get("/api/opportunities/:id/evidences", (req, res) => {
    const id = parseInt(req.params.id);
    const evs = storage.getEvidencesByOpportunity(id);
    res.json(evs);
  });

  app.post("/api/opportunities/:id/evidences", (req, res) => {
    const opportunityId = parseInt(req.params.id);
    const ev = storage.createEvidence({ ...req.body, opportunityId });
    res.status(201).json(ev);
  });

  // ─── Competitors ───
  app.get("/api/opportunities/:id/competitors", (req, res) => {
    const id = parseInt(req.params.id);
    const comps = storage.getCompetitorsByOpportunity(id);
    res.json(comps);
  });

  app.post("/api/opportunities/:id/competitors", (req, res) => {
    const opportunityId = parseInt(req.params.id);
    const comp = storage.createCompetitor({ ...req.body, opportunityId });
    res.status(201).json(comp);
  });

  // ─── Score Weights ───
  app.get("/api/score-weights", (_req, res) => {
    const weights = storage.getScoreWeights();
    res.json(weights);
  });

  app.patch("/api/score-weights/:dimension", (req, res) => {
    const { dimension } = req.params;
    const { weight } = req.body;
    const updated = storage.updateScoreWeight(dimension, weight);
    if (!updated) return res.status(404).json({ error: "Weight not found" });
    res.json(updated);
  });

  app.post("/api/score-weights/reset", (_req, res) => {
    storage.resetScoreWeights();
    res.json({ success: true });
  });

  // ─── Recalculate all scores ───
  // NOTE: this recalculates `recommendation` (auto) for all opportunities.
  // It does NOT touch `userDecision` (manual override).
  app.post("/api/recalculate-scores", (_req, res) => {
    const weights = weightsFromDb(storage.getScoreWeights());
    const allOpps = storage.getOpportunities();
    let updated = 0;

    for (const opp of allOpps) {
      const brazilFit = calculateBrazilFit(opp);
      const { totalScore } = calculateScore({ ...opp, brazilFit }, weights);
      const recommendation = getRecommendation(totalScore);
      // Only update score-related fields, never touch userDecision
      storage.updateOpportunity(opp.id, { brazilFit, totalScore, recommendation });
      updated++;
    }

    res.json({ updated, message: `${updated} opportunities recalculated` });
  });

  return httpServer;
}
