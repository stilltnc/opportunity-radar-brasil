import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Source } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Plug,
  MessageSquare,
  Rocket as ProductHuntIcon,
  Twitter,
  Star,
  AlertCircle,
  Youtube,
  Smartphone,
  Users,
  Sparkles,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Signal,
  Info,
} from "lucide-react";

const sourceIcons: Record<string, any> = {
  reddit: MessageSquare,
  producthunt: ProductHuntIcon,
  twitter: Twitter,
  g2: Star,
  reclameaqui: AlertCircle,
  youtube: Youtube,
  appstore: Smartphone,
  indiehackers: Users,
  yc_rfs: Sparkles,
  manual: FileText,
};

function getStatusConfig(status: string) {
  switch (status) {
    case "active":
      return { label: "Ativa", icon: CheckCircle2, color: "text-emerald-500" };
    case "inactive":
      return { label: "Inativa", icon: XCircle, color: "text-muted-foreground" };
    case "error":
      return { label: "Erro", icon: AlertCircle, color: "text-red-400" };
    default:
      return { label: status, icon: Clock, color: "text-muted-foreground" };
  }
}

export default function Connectors() {
  const { toast } = useToast();

  const { data: sources, isLoading } = useQuery<Source[]>({
    queryKey: ["/api/sources"],
  });

  const toggleSource = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest("PATCH", `/api/sources/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sources"] });
      toast({ title: "Conector atualizado" });
    },
  });

  const activeSources = sources?.filter((s) => s.status === "active").length || 0;
  const totalSignals = sources?.reduce((sum, s) => sum + s.signalCount, 0) || 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <Plug className="w-5 h-5" />
          Conectores / Fontes
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gerencie as fontes de dados para coleta de sinais e oportunidades
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold">{sources?.length || 0}</div>
            <div className="text-[11px] text-muted-foreground">Total</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-emerald-500">{activeSources}</div>
            <div className="text-[11px] text-muted-foreground">Ativas</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold">{totalSignals.toLocaleString()}</div>
            <div className="text-[11px] text-muted-foreground">Sinais</div>
          </CardContent>
        </Card>
      </div>

      {/* Sources list */}
      <div className="space-y-3">
        {isLoading ? (
          [...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))
        ) : (
          sources?.map((source) => {
            const Icon = sourceIcons[source.type] || Signal;
            const sc = getStatusConfig(source.status);
            const StatusIcon = sc.icon;

            return (
              <Card key={source.id} data-testid={`source-${source.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{source.name}</h3>
                        <StatusIcon className={`w-3.5 h-3.5 ${sc.color}`} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {source.description}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                        <span className="text-[11px] text-muted-foreground">
                          {source.signalCount} sinais
                        </span>
                        {source.lastFetchedAt && (
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Última coleta:{" "}
                            {new Date(source.lastFetchedAt).toLocaleDateString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                        {source.status === "inactive" && (
                          <Badge variant="outline" className="text-[10px] text-amber-500 border-amber-500/20">
                            Requer API key
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Switch
                      checked={source.status === "active"}
                      onCheckedChange={(checked) =>
                        toggleSource.mutate({
                          id: source.id,
                          status: checked ? "active" : "inactive",
                        })
                      }
                      data-testid={`toggle-source-${source.id}`}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Info about connectors */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <div className="text-xs text-muted-foreground space-y-1.5">
              <p className="font-medium text-foreground">Sobre os conectores</p>
              <p>
                Na V1, os dados são coletados via datasets de exemplo realistas.
                Cada conector tem um contrato de dados definido para facilitar a
                substituição por integrações reais.
              </p>
              <p>Para conectar uma nova fonte na V2:</p>
              <ol className="list-decimal ml-4 space-y-0.5">
                <li>Implemente a interface <code className="text-[11px] bg-muted px-1 rounded">ISignalCollector</code></li>
                <li>Retorne dados no formato <code className="text-[11px] bg-muted px-1 rounded">RawSignal</code></li>
                <li>Registre o conector no pipeline de ingestão</li>
                <li>Adicione a API key no <code className="text-[11px] bg-muted px-1 rounded">.env</code></li>
              </ol>
              <p className="mt-1">
                Conectores que precisam de API key: X/Twitter (TWITTER_BEARER_TOKEN),
                YouTube (YOUTUBE_API_KEY). Os demais usam dados públicos.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
