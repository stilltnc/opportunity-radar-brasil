import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import type { Opportunity, Evidence, Competitor } from "@shared/schema";
import { SCORE_DIMENSIONS, BRAZIL_FIT_DIMENSIONS, getEffectiveStatus } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Rocket,
  Eye,
  XCircle,
  Globe,
  Users,
  Target,
  AlertTriangle,
  DollarSign,
  Zap,
  Calendar,
  ExternalLink,
  MessageSquare,
  ThumbsUp,
  Swords,
  BarChart3,
  Lightbulb,
  Megaphone,
  Clock,
  Bot,
  UserCheck,
  X,
} from "lucide-react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Cell,
} from "recharts";

function statusConfig(s: string) {
  switch (s) {
    case "build_now":
      return { label: "Construir Agora", icon: Rocket, color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" };
    case "monitor":
      return { label: "Monitorar", icon: Eye, color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" };
    case "discard":
      return { label: "Descartar", icon: XCircle, color: "bg-red-500/10 text-red-500 dark:text-red-400 border-red-500/20" };
    case "backlog":
      return { label: "Backlog", icon: Clock, color: "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20" };
    default:
      return { label: s, icon: Eye, color: "" };
  }
}

function ScoreBar({ value, label, max = 10 }: { value: number; label: string; max?: number }) {
  const pct = (value / max) * 100;
  const color = value >= 7 ? "bg-emerald-500" : value >= 4.5 ? "bg-amber-500" : "bg-red-400";
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-36 shrink-0 truncate">{label}</span>
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono font-semibold w-8 text-right">{value.toFixed(1)}</span>
    </div>
  );
}

interface DetailData extends Opportunity {
  evidences: Evidence[];
  competitors: Competitor[];
  scoreBreakdown: Array<{ dimension: string; value: number; weight: number; weightedScore: number }>;
}

export default function OpportunityDetail() {
  const [, params] = useRoute("/opportunities/:id");
  const id = params?.id ? parseInt(params.id) : 0;
  const { toast } = useToast();

  const { data, isLoading } = useQuery<DetailData>({
    queryKey: ["/api/opportunities", id],
    queryFn: () => apiRequest("GET", `/api/opportunities/${id}`).then((r) => r.json()),
    enabled: id > 0,
  });

  // Mutation for user decision (dedicated endpoint)
  const setDecisionMutation = useMutation({
    mutationFn: (userDecision: string | null) =>
      apiRequest("PATCH", `/api/opportunities/${id}/decision`, { userDecision }).then((r) => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/opportunities", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/opportunities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Decisão atualizada" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center py-16">
        <p className="text-muted-foreground">Oportunidade não encontrada</p>
        <Link href="/opportunities">
          <Button variant="ghost" size="sm" className="mt-2">
            <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
          </Button>
        </Link>
      </div>
    );
  }

  const effectiveStatus = getEffectiveStatus(data);
  const effectiveSt = statusConfig(effectiveStatus);
  const EffectiveIcon = effectiveSt.icon;
  const autoSt = statusConfig(data.recommendation);
  const hasOverride = data.userDecision !== null;

  // Radar chart data
  const radarData = SCORE_DIMENSIONS.map((dim) => ({
    subject: dim.label.replace(/ /g, "\n").substring(0, 15),
    value: (data as any)[dim.key] ?? 5,
    fullMark: 10,
  }));

  // Brazil fit bars
  const brazilBars = BRAZIL_FIT_DIMENSIONS.map((dim) => ({
    name: dim.label,
    value: (data as any)[dim.key] ?? 5,
  }));

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Link href="/opportunities">
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
            <ArrowLeft className="w-3 h-3" /> Oportunidades
          </Button>
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge variant="outline" className={`text-xs ${effectiveSt.color} border`}>
              <EffectiveIcon className="w-3 h-3 mr-1" />
              {effectiveSt.label}
              {hasOverride && <span className="ml-1 text-[9px]">(manual)</span>}
            </Badge>
            <Badge variant="outline" className="text-xs">{data.category}</Badge>
            <Badge variant="outline" className="text-xs">
              <Globe className="w-3 h-3 mr-1" />
              BR {data.brazilFit?.toFixed(1)}
            </Badge>
          </div>
          <h1 className="text-xl font-bold tracking-tight">{data.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{data.corePain}</p>
        </div>

        {/* Score circle */}
        <div className="flex flex-col items-center shrink-0">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="18" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
              <circle
                cx="20" cy="20" r="18" fill="none"
                stroke={data.totalScore >= 7 ? "hsl(160, 84%, 28%)" : data.totalScore >= 4.5 ? "hsl(40, 90%, 50%)" : "hsl(0, 72%, 51%)"}
                strokeWidth="3"
                strokeDasharray={`${(data.totalScore / 10) * (2 * Math.PI * 18)} ${2 * Math.PI * 18}`}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-lg font-bold">{data.totalScore.toFixed(1)}</span>
          </div>
          <span className="text-[10px] text-muted-foreground mt-1">Score Total</span>
        </div>
      </div>

      {/* Recommendation vs Decision — clear separation */}
      <Card>
        <CardContent className="p-4 space-y-3">
          {/* Auto recommendation */}
          <div className="flex items-center gap-3">
            <Bot className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <span className="text-xs text-muted-foreground">Recomendação automática (score {data.totalScore.toFixed(1)}):</span>
              <div className="mt-0.5">
                <Badge variant="outline" className={`text-xs ${autoSt.color} border`}>
                  {autoSt.label}
                </Badge>
              </div>
            </div>
          </div>

          {/* Manual user decision */}
          <div className="flex items-center gap-3 pt-2 border-t">
            <UserCheck className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <span className="text-xs text-muted-foreground">Sua decisão manual:</span>
              <div className="flex items-center gap-2 mt-1">
                <Select
                  value={data.userDecision ?? "__auto__"}
                  onValueChange={(v) => {
                    setDecisionMutation.mutate(v === "__auto__" ? null : v);
                  }}
                >
                  <SelectTrigger className="w-52 h-8 text-xs" data-testid="user-decision-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__auto__">
                      Seguir recomendação automática
                    </SelectItem>
                    <SelectItem value="build_now">Construir Agora</SelectItem>
                    <SelectItem value="monitor">Monitorar</SelectItem>
                    <SelectItem value="discard">Descartar</SelectItem>
                    <SelectItem value="backlog">Backlog</SelectItem>
                  </SelectContent>
                </Select>
                {hasOverride && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-muted-foreground"
                    onClick={() => setDecisionMutation.mutate(null)}
                    data-testid="clear-decision"
                  >
                    <X className="w-3 h-3 mr-1" /> Limpar
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="text-[10px] text-muted-foreground pt-1">
            {data.signalCount} sinais coletados · Atualizado em{" "}
            {new Date(data.updatedAt).toLocaleDateString("pt-BR")}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="h-8">
          <TabsTrigger value="overview" className="text-xs h-7">Visão Geral</TabsTrigger>
          <TabsTrigger value="score" className="text-xs h-7">Score</TabsTrigger>
          <TabsTrigger value="brazil" className="text-xs h-7">Brasil Fit</TabsTrigger>
          <TabsTrigger value="evidence" className="text-xs h-7">Evidências ({data.evidences?.length || 0})</TabsTrigger>
          <TabsTrigger value="competitors" className="text-xs h-7">Concorrentes ({data.competitors?.length || 0})</TabsTrigger>
          <TabsTrigger value="mvp" className="text-xs h-7">MVP</TabsTrigger>
        </TabsList>

        {/* ── Overview ── */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" /> ICP
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.icp}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" /> Diferenciação
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.differentiationAngle || "—"}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-blue-500" /> Canal Inicial
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.initialChannel || "—"}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-500" /> Pricing Sugerido
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.suggestedPricing || "—"}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" /> Risco Principal
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.mainRisk || "—"}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-purple-500" /> Sinais
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-2xl font-bold">{data.signalCount}</p>
                <p className="text-xs text-muted-foreground">sinais coletados de fontes públicas</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Score Breakdown ── */}
        <TabsContent value="score" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Breakdown do Score</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-2.5">
                {data.scoreBreakdown?.map((b) => {
                  const dim = SCORE_DIMENSIONS.find(
                    (d) => d.key === b.dimension
                  );
                  return (
                    <div key={b.dimension}>
                      <ScoreBar
                        value={b.value}
                        label={dim?.label || b.dimension}
                      />
                      <div className="flex justify-between ml-[9.5rem] text-[10px] text-muted-foreground mt-0.5">
                        <span>Peso: {(b.weight * 100).toFixed(0)}%</span>
                        <span>
                          Contribuição: {b.weightedScore.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 border-t flex justify-between items-center">
                  <span className="text-sm font-medium">Score Total</span>
                  <span className="text-lg font-bold">
                    {data.totalScore.toFixed(1)}
                  </span>
                </div>
                <div className="pt-1 flex justify-between items-center text-xs text-muted-foreground">
                  <span>Recomendação automática:</span>
                  <Badge variant="outline" className={`text-[10px] ${autoSt.color} border`}>
                    {autoSt.label}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Radar de Dimensões</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                      />
                      <PolarRadiusAxis
                        angle={30}
                        domain={[0, 10]}
                        tick={{ fontSize: 8, fill: "hsl(var(--muted-foreground))" }}
                      />
                      <Radar
                        name="Score"
                        dataKey="value"
                        stroke="hsl(var(--primary))"
                        fill="hsl(var(--primary))"
                        fillOpacity={0.2}
                        strokeWidth={2}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "hsl(var(--foreground))",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Brazil Fit ── */}
        <TabsContent value="brazil" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Globe className="w-4 h-4 text-primary" />
                Brazil Fit Score: {data.brazilFit?.toFixed(1)} / 10
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={brazilBars}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" domain={[0, 10]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "hsl(var(--foreground))",
                      }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                      {brazilBars.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={
                            entry.value >= 8
                              ? "hsl(160, 84%, 28%)"
                              : entry.value >= 5
                                ? "hsl(40, 90%, 50%)"
                                : "hsl(0, 72%, 51%)"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Evidence ── */}
        <TabsContent value="evidence" className="space-y-3">
          {data.evidences?.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <MessageSquare className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhuma evidência coletada ainda</p>
                <p className="text-xs text-muted-foreground/60">Conecte fontes para coletar sinais automaticamente</p>
              </CardContent>
            </Card>
          ) : (
            data.evidences?.map((ev) => (
              <Card key={ev.id}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="text-[10px] shrink-0 mt-0.5">
                      {ev.sourceType}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-relaxed">{ev.content}</p>
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        {ev.author && (
                          <span className="text-[11px] text-muted-foreground">
                            @{ev.author}
                          </span>
                        )}
                        {ev.date && (
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(ev.date).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                        {(ev.upvotes ?? 0) > 0 && (
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <ThumbsUp className="w-3 h-3" />
                            {ev.upvotes}
                          </span>
                        )}
                        {ev.sentiment && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              ev.sentiment === "positive"
                                ? "text-emerald-500 border-emerald-500/20"
                                : ev.sentiment === "negative"
                                  ? "text-red-400 border-red-400/20"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {ev.sentiment === "positive" ? "Positivo" : ev.sentiment === "negative" ? "Negativo" : "Neutro"}
                          </Badge>
                        )}
                        {ev.url && (
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-primary flex items-center gap-1 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" /> Fonte
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* ── Competitors ── */}
        <TabsContent value="competitors" className="space-y-3">
          {data.competitors?.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Swords className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum concorrente mapeado</p>
              </CardContent>
            </Card>
          ) : (
            data.competitors?.map((comp) => (
              <Card key={comp.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{comp.name}</h3>
                        {comp.marketShare && (
                          <Badge variant="outline" className="text-[10px]">
                            {comp.marketShare === "dominant"
                              ? "Dominante"
                              : comp.marketShare === "significant"
                                ? "Relevante"
                                : comp.marketShare === "niche"
                                  ? "Nicho"
                                  : "Emergente"}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{comp.description}</p>
                      {comp.pricing && (
                        <p className="text-xs mt-1">
                          <DollarSign className="w-3 h-3 inline text-emerald-500" />{" "}
                          {comp.pricing}
                        </p>
                      )}
                      {comp.weaknesses && (
                        <p className="text-xs text-muted-foreground mt-1">
                          <AlertTriangle className="w-3 h-3 inline text-amber-500" />{" "}
                          {comp.weaknesses}
                        </p>
                      )}
                    </div>
                    {comp.url && (
                      <a href={comp.url} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="sm" className="h-7 text-xs">
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* ── MVP ── */}
        <TabsContent value="mvp" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" /> MVP 7 Dias
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.mvp7days || "Não definido"}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-500" /> MVP 30 Dias
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm">{data.mvp30days || "Não definido"}</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
