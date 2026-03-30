import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ScoreWeight } from "@shared/schema";
import { SCORE_DIMENSIONS } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Settings as SettingsIcon, RotateCcw, RefreshCw, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function Settings() {
  const { toast } = useToast();

  const { data: weights, isLoading } = useQuery<ScoreWeight[]>({
    queryKey: ["/api/score-weights"],
  });

  const updateWeight = useMutation({
    mutationFn: ({ dimension, weight }: { dimension: string; weight: number }) =>
      apiRequest("PATCH", `/api/score-weights/${dimension}`, { weight }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/score-weights"] });
    },
  });

  const resetWeights = useMutation({
    mutationFn: () => apiRequest("POST", "/api/score-weights/reset"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/score-weights"] });
      toast({ title: "Pesos restaurados para o padrão" });
    },
  });

  const recalculate = useMutation({
    mutationFn: () => apiRequest("POST", "/api/recalculate-scores").then((r) => r.json()),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/opportunities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: `${data.updated} oportunidades recalculadas` });
    },
  });

  const totalWeight =
    weights?.reduce((sum, w) => sum + w.weight, 0) || 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-5 h-5" />
          Configuração do Score
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Ajuste os pesos de cada dimensão para personalizar o ranking de
          oportunidades. O score final é a soma ponderada de todas as dimensões.
        </p>
      </div>

      {/* Formula explanation */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Fórmula do Score</CardTitle>
          <CardDescription className="text-xs">
            Score = Σ (valor_dimensão × peso_dimensão)
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-muted/50 rounded-lg p-3 text-xs font-mono text-muted-foreground">
            <p>score = (painIntensity × w₁) + (painFrequency × w₂) + (urgency × w₃) + ...</p>
            <p className="mt-1">Cada dimensão: 1-10 | Soma dos pesos: 1.0 | Score final: 1-10</p>
            <p className="mt-1">≥ 7.0 → Construir Agora | ≥ 4.5 → Monitorar | &lt; 4.5 → Descartar</p>
          </div>
        </CardContent>
      </Card>

      {/* Weights */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Pesos das Dimensões</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Soma atual:{" "}
                <span
                  className={`font-mono font-semibold ${
                    Math.abs(totalWeight - 1) < 0.01
                      ? "text-emerald-500"
                      : "text-amber-500"
                  }`}
                >
                  {totalWeight.toFixed(2)}
                </span>{" "}
                / 1.00
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => resetWeights.mutate()}
                disabled={resetWeights.isPending}
              >
                <RotateCcw className="w-3 h-3" />
                Restaurar
              </Button>
              <Button
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => recalculate.mutate()}
                disabled={recalculate.isPending}
              >
                <RefreshCw className={`w-3 h-3 ${recalculate.isPending ? "animate-spin" : ""}`} />
                Recalcular
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-5">
          {isLoading ? (
            [...Array(10)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))
          ) : (
            weights?.map((w) => {
              const dim = SCORE_DIMENSIONS.find((d) => d.key === w.dimension);
              return (
                <div key={w.dimension} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{w.label}</span>
                      {dim?.description && (
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-3.5 h-3.5 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent side="right" className="max-w-xs text-xs">
                            {dim.description}
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                    <span className="text-sm font-mono font-semibold text-primary">
                      {(w.weight * 100).toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    value={[w.weight * 100]}
                    min={0}
                    max={30}
                    step={1}
                    onValueChange={([val]) =>
                      updateWeight.mutate({
                        dimension: w.dimension,
                        weight: val / 100,
                      })
                    }
                    className="w-full"
                    data-testid={`weight-${w.dimension}`}
                  />
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Info */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p>
                Após ajustar os pesos, clique em "Recalcular" para atualizar os
                scores de todas as oportunidades.
              </p>
              <p>
                Idealmente a soma dos pesos deve ser 1.00 (100%). Se a soma for
                diferente, o score pode ultrapassar a escala 1-10.
              </p>
              <p>
                O Brazil Fit Score é calculado separadamente como a média das 9
                sub-dimensões brasileiras, e então entra como uma dimensão
                normal no score final.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
