import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { Opportunity } from "@shared/schema";
import { CATEGORIES, getEffectiveStatus } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Radar,
  Globe,
  Rocket,
  Eye,
  XCircle,
  ArrowUpDown,
  LayoutGrid,
  List,
  Users,
  TrendingUp,
  Zap,
} from "lucide-react";

function statusConfig(status: string) {
  switch (status) {
    case "build_now":
      return {
        label: "Construir Agora",
        icon: Rocket,
        color:
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      };
    case "monitor":
      return {
        label: "Monitorar",
        icon: Eye,
        color:
          "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      };
    case "discard":
      return {
        label: "Descartar",
        icon: XCircle,
        color:
          "bg-red-500/10 text-red-500 dark:text-red-400 border-red-500/20",
      };
    case "backlog":
      return {
        label: "Backlog",
        icon: Eye,
        color:
          "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20",
      };
    default:
      return { label: status, icon: Eye, color: "" };
  }
}

function ScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 18;
  const filled = (score / 10) * circumference;
  const color =
    score >= 7
      ? "stroke-emerald-500"
      : score >= 4.5
        ? "stroke-amber-500"
        : "stroke-red-400";

  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r="18"
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="3"
        />
        <circle
          cx="20"
          cy="20"
          r="18"
          fill="none"
          className={color}
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - filled}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold">{score.toFixed(1)}</span>
    </div>
  );
}

function OpportunityCard({ opp }: { opp: Opportunity }) {
  const effective = getEffectiveStatus(opp);
  const st = statusConfig(effective);
  const StIcon = st.icon;
  const hasOverride = opp.userDecision !== null;

  return (
    <Link href={`/opportunities/${opp.id}`}>
      <Card
        className="hover:border-primary/30 transition-all cursor-pointer group h-full"
        data-testid={`opp-card-${opp.id}`}
      >
        <CardContent className="p-4 flex flex-col h-full">
          <div className="flex items-start gap-3">
            <ScoreRing score={opp.totalScore} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className={`text-[10px] px-1.5 py-0 ${st.color} border`}
                >
                  {hasOverride && <span className="mr-0.5">✋</span>}
                  <StIcon className="w-3 h-3 mr-1" />
                  {st.label}
                </Badge>
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0"
                >
                  {opp.category}
                </Badge>
              </div>
              <h3 className="text-sm font-semibold mt-1.5 group-hover:text-primary transition-colors line-clamp-1">
                {opp.title}
              </h3>
            </div>
          </div>

          <p className="text-xs text-muted-foreground mt-2 line-clamp-2 flex-1">
            {opp.corePain}
          </p>

          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-border/50">
            <div className="flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-primary" />
              <div>
                <div className="text-[10px] text-muted-foreground">
                  Brasil Fit
                </div>
                <div className="text-xs font-semibold">
                  {opp.brazilFit?.toFixed(1)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-3 h-3 text-blue-500" />
              <div>
                <div className="text-[10px] text-muted-foreground">ICP</div>
                <div className="text-xs font-semibold">
                  {opp.icpClarity?.toFixed(0)}/10
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-amber-500" />
              <div>
                <div className="text-[10px] text-muted-foreground">MVP</div>
                <div className="text-xs font-semibold">
                  {opp.mvpSimplicity?.toFixed(0)}/10
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function OpportunityRow({ opp }: { opp: Opportunity }) {
  const effective = getEffectiveStatus(opp);
  const st = statusConfig(effective);
  const StIcon = st.icon;
  const hasOverride = opp.userDecision !== null;

  return (
    <Link href={`/opportunities/${opp.id}`}>
      <div
        className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer group border border-transparent hover:border-primary/20"
        data-testid={`opp-row-${opp.id}`}
      >
        <ScoreRing score={opp.totalScore} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold group-hover:text-primary transition-colors truncate">
              {opp.title}
            </h3>
            <Badge
              variant="outline"
              className={`text-[10px] px-1.5 py-0 ${st.color} border shrink-0`}
            >
              {hasOverride && <span className="mr-0.5">✋</span>}
              <StIcon className="w-3 h-3 mr-1" />
              {st.label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
            {opp.corePain}
          </p>
        </div>
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <div className="text-center">
            <div className="text-[10px] text-muted-foreground">Categoria</div>
            <div className="text-xs font-medium">{opp.category}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-muted-foreground">Brasil</div>
            <div className="text-xs font-semibold">
              {opp.brazilFit?.toFixed(1)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-muted-foreground">Sinais</div>
            <div className="text-xs font-medium">{opp.signalCount}</div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Opportunities() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { data: opportunities, isLoading } = useQuery<Opportunity[]>({
    queryKey: ["/api/opportunities"],
  });

  const filtered = opportunities?.filter((o) => {
    if (category && category !== "all" && o.category !== category) return false;
    const effective = getEffectiveStatus(o);
    if (status && status !== "all" && effective !== status) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        o.title.toLowerCase().includes(q) ||
        o.corePain.toLowerCase().includes(q) ||
        o.icp.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Oportunidades</h1>
        <p className="text-sm text-muted-foreground">
          {filtered?.length || 0} oportunidades mapeadas
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por título, dor ou ICP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
            data-testid="search-input"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-44 h-9 text-sm">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas categorias</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-40 h-9 text-sm">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos status</SelectItem>
            <SelectItem value="build_now">Construir Agora</SelectItem>
            <SelectItem value="monitor">Monitorar</SelectItem>
            <SelectItem value="discard">Descartar</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex gap-1 border rounded-md p-0.5">
          <Button
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => setViewMode("grid")}
            data-testid="view-grid"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant={viewMode === "list" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => setViewMode("list")}
            data-testid="view-list"
          >
            <List className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Status pills */}
      <div className="flex gap-2 flex-wrap">
        {["all", "build_now", "monitor", "discard", "backlog"].map((s) => {
          const count =
            s === "all"
              ? opportunities?.length || 0
              : opportunities?.filter((o) => getEffectiveStatus(o) === s).length ||
                0;
          const conf =
            s === "all"
              ? { label: "Todas", icon: Radar, color: "" }
              : statusConfig(s);
          const Icon = conf.icon;
          const isActive = status === s;
          return (
            <Button
              key={s}
              variant={isActive ? "secondary" : "ghost"}
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={() => setStatus(s)}
            >
              <Icon className="w-3 h-3" />
              {conf.label} ({count})
            </Button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      ) : filtered && filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Radar className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">
            Nenhuma oportunidade encontrada
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            Tente ajustar os filtros ou termos de busca
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered?.map((opp) => (
            <OpportunityCard key={opp.id} opp={opp} />
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          {filtered?.map((opp) => (
            <OpportunityRow key={opp.id} opp={opp} />
          ))}
        </div>
      )}
    </div>
  );
}
