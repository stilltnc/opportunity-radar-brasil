import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Radar,
  Eye,
  Rocket,
  Activity,
  Globe,
  ArrowRight,
  User,
} from "lucide-react";
import type { Opportunity } from "@shared/schema";
import { getEffectiveStatus } from "@shared/schema";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  color,
  loading,
}: {
  title: string;
  value: string | number;
  icon: any;
  description?: string;
  color?: string;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className="h-8 w-16 mb-1" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {title}
          </span>
          <Icon className={`w-4 h-4 ${color || "text-muted-foreground"}`} />
        </div>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

function ScoreBar({ score }: { score: number }) {
  const percentage = (score / 10) * 100;
  const color =
    score >= 7
      ? "bg-emerald-500"
      : score >= 4.5
        ? "bg-amber-500"
        : "bg-red-400";
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-xs font-mono font-semibold w-8 text-right">
        {score.toFixed(1)}
      </span>
    </div>
  );
}

function effectiveStatusLabel(opp: Opportunity) {
  const effective = getEffectiveStatus(opp);
  const hasOverride = opp.userDecision !== null;
  switch (effective) {
    case "build_now":
      return { label: "Construir", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", hasOverride };
    case "monitor":
      return { label: "Monitorar", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", hasOverride };
    case "discard":
      return { label: "Descartar", color: "bg-red-500/10 text-red-500 dark:text-red-400 border-red-500/20", hasOverride };
    case "backlog":
      return { label: "Backlog", color: "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20", hasOverride };
    default:
      return { label: effective, color: "", hasOverride };
  }
}

interface StatsData {
  totalOpportunities: number;
  buildNow: number;
  monitor: number;
  discard: number;
  avgScore: number;
  topCategory: string;
  totalSignals: number;
  activeSources: number;
  autoRecommendation: { build_now: number; monitor: number; discard: number };
  userOverrides: number;
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<StatsData>({
    queryKey: ["/api/stats"],
  });

  const { data: opportunities, isLoading: oppsLoading } = useQuery<
    Opportunity[]
  >({
    queryKey: ["/api/opportunities"],
  });

  const topOpps = opportunities?.slice(0, 8) || [];
  const buildNowOpps =
    opportunities?.filter((o) => getEffectiveStatus(o) === "build_now") || [];

  // Category distribution for chart
  const categoryData = opportunities
    ? Object.entries(
        opportunities.reduce(
          (acc, o) => {
            acc[o.category] = (acc[o.category] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        )
      )
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6)
    : [];

  // Score distribution for bar chart
  const scoreData = topOpps.map((o) => ({
    name: o.title.length > 20 ? o.title.substring(0, 20) + "…" : o.title,
    score: o.totalScore,
    brazilFit: o.brazilFit,
  }));

  const COLORS = [
    "hsl(160, 84%, 28%)",
    "hsl(200, 75%, 40%)",
    "hsl(40, 90%, 50%)",
    "hsl(280, 60%, 50%)",
    "hsl(20, 85%, 55%)",
    "hsl(340, 60%, 50%)",
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral das oportunidades de SaaS/Apps para o mercado brasileiro
        </p>
      </div>

      {/* KPI Cards — based on effective status (userDecision ?? recommendation) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          title="Oportunidades"
          value={stats?.totalOpportunities || 0}
          icon={Radar}
          description="Total mapeado"
          color="text-primary"
          loading={statsLoading}
        />
        <StatCard
          title="Construir Agora"
          value={stats?.buildNow || 0}
          icon={Rocket}
          description={
            stats?.userOverrides
              ? `${stats.autoRecommendation.build_now} auto · ${stats.userOverrides} com override`
              : "Score ≥ 7.0"
          }
          color="text-emerald-500"
          loading={statsLoading}
        />
        <StatCard
          title="Monitorar"
          value={stats?.monitor || 0}
          icon={Eye}
          description="Score 4.5-6.9"
          color="text-amber-500"
          loading={statsLoading}
        />
        <StatCard
          title="Score Médio"
          value={stats?.avgScore?.toFixed(1) || "—"}
          icon={Activity}
          description={`${stats?.activeSources || 0} fontes ativas`}
          color="text-blue-500"
          loading={statsLoading}
        />
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top opportunities ranking */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">
                Ranking de Oportunidades
              </CardTitle>
              <Link
                href="/opportunities"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                Ver todas <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {oppsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {topOpps.map((opp, idx) => {
                  const st = effectiveStatusLabel(opp);
                  return (
                    <Link key={opp.id} href={`/opportunities/${opp.id}`}>
                      <div
                        className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer group"
                        data-testid={`opp-row-${opp.id}`}
                      >
                        <span className="text-xs font-mono text-muted-foreground w-5 text-right">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                              {opp.title}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${st.color} border shrink-0`}
                            >
                              {st.hasOverride && <User className="w-2.5 h-2.5 mr-0.5" />}
                              {st.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-[11px] text-muted-foreground">
                              {opp.category}
                            </span>
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Globe className="w-3 h-3" />
                              BR {opp.brazilFit?.toFixed(1)}
                            </span>
                          </div>
                        </div>
                        <div className="w-32 shrink-0">
                          <ScoreBar score={opp.totalScore} />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sidebar: Category distribution */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                Por Categoria
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {oppsLoading ? (
                <Skeleton className="h-[180px] w-full" />
              ) : (
                <div className="h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "hsl(var(--foreground))",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="space-y-1.5 mt-2">
                {categoryData.map((cat, i) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{
                          backgroundColor: COLORS[i % COLORS.length],
                        }}
                      />
                      <span className="text-muted-foreground">{cat.name}</span>
                    </div>
                    <span className="font-medium">{cat.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Build Now highlights */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Rocket className="w-4 h-4 text-emerald-500" />
                Construir Agora
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {oppsLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : buildNowOpps.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Nenhuma oportunidade com status efetivo "construir"
                </p>
              ) : (
                buildNowOpps.slice(0, 4).map((opp) => (
                  <Link key={opp.id} href={`/opportunities/${opp.id}`}>
                    <div className="p-2 rounded-md hover:bg-accent/50 transition-colors cursor-pointer">
                      <div className="text-xs font-medium truncate">
                        {opp.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                        {opp.corePain}
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Score comparison chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">
            Score Total vs Aderência Brasil — Top 8
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {oppsLoading ? (
            <Skeleton className="h-[250px] w-full" />
          ) : (
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={scoreData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 40 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    angle={-35}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis
                    domain={[0, 10]}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    width={30}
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
                  <Bar
                    dataKey="score"
                    name="Score Total"
                    fill="hsl(var(--chart-1))"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                  />
                  <Bar
                    dataKey="brazilFit"
                    name="Brazil Fit"
                    fill="hsl(var(--chart-3))"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
