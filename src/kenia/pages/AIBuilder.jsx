import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/kenia/components/ui/card";
import { Button } from "@/kenia/components/ui/button";
import { Input } from "@/kenia/components/ui/input";
import { Textarea } from "@/kenia/components/ui/textarea";
import { Badge } from "@/kenia/components/ui/badge";
import { Separator } from "@/kenia/components/ui/separator";
import { ScrollArea } from "@/kenia/components/ui/scroll-area";
import { toast } from "sonner";
import {
  Sparkles, Send, Loader2, CheckCircle2, AlertCircle,
  Download, Copy, ChevronDown, ChevronUp, FileText, FolderOpen,
} from "lucide-react";

const PROGRESS_EVENTS = {
  received_prompt: { label: "Recebendo prompt", icon: "📨", color: "blue" },
  analyzing_project: { label: "Analisando projeto", icon: "🔍", color: "blue" },
  calling_ollama: { label: "Chamando Ollama", icon: "🤖", color: "purple" },
  receiving_model_output: { label: "Recebendo saída do modelo", icon: "⚙️", color: "purple" },
  generating_plan: { label: "Gerando plano", icon: "📋", color: "orange" },
  preparing_files: { label: "Preparando arquivos", icon: "📦", color: "orange" },
  completed: { label: "Concluído", icon: "✅", color: "green" },
  error: { label: "Erro", icon: "❌", color: "red" },
};

const AI_BUILDER_URL = (
  import.meta.env.VITE_AI_BUILDER_URL ||
  "http://localhost:8000"
).replace(/\/$/, "");

export default function AIBuilder() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [progressEvents, setProgressEvents] = useState([]);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [expandedFiles, setExpandedFiles] = useState({});
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [progressEvents]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast.error("Digite um prompt para o AI Builder");
      return;
    }

    setLoading(true);
    setProgressEvents([
      { type: "received_prompt", message: "Prompt recebido", timestamp: new Date() },
      { type: "calling_ollama", message: `Conectando a ${AI_BUILDER_URL}…`, timestamp: new Date() },
    ]);
    setGeneratedPlan(null);

    const eventUrl = `${AI_BUILDER_URL}/api/ai-builder/events?prompt=${encodeURIComponent(prompt)}`;
    console.log("AI Builder backend:", AI_BUILDER_URL);
    console.log("Connecting SSE:", eventUrl);

    let eventSource;
    let finished = false;

    const finish = (ok, msg) => {
      if (finished) return;
      finished = true;
      try { eventSource?.close(); } catch {}
      setLoading(false);
      if (!ok && msg) {
        toast.error(msg);
        setProgressEvents((prev) => [
          ...prev,
          { type: "error", message: msg, timestamp: new Date() },
        ]);
      }
    };

    try {
      eventSource = new EventSource(eventUrl);

      eventSource.addEventListener("progress", (e) => {
        try {
          const data = JSON.parse(e.data);
          setProgressEvents((prev) => [
            ...prev,
            { type: data.type, message: data.message, timestamp: new Date() },
          ]);
        } catch {}
      });

      eventSource.addEventListener("result", (e) => {
        try {
          const data = JSON.parse(e.data);
          setGeneratedPlan(data);
          setProgressEvents((prev) => [
            ...prev,
            { type: "completed", message: "Plano gerado com sucesso", timestamp: new Date() },
          ]);
          finish(true);
        } catch (err) {
          finish(false, "Erro ao processar resultado");
        }
      });

      eventSource.addEventListener("error", async () => {
        // SSE falhou (provável: backend local inacessível pelo preview). Fallback para POST.
        try {
          const res = await fetch(`${AI_BUILDER_URL}/api/ai-builder/message`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          setGeneratedPlan(data);
          setProgressEvents((prev) => [
            ...prev,
            { type: "completed", message: "Plano gerado com sucesso", timestamp: new Date() },
          ]);
          finish(true);
        } catch (err) {
          finish(
            false,
            `Backend indisponível em ${AI_BUILDER_URL}. Verifique se o servidor local está rodando.`,
          );
        }
      });
    } catch (err) {
      finish(false, err?.message || "Erro ao conectar ao backend");
    }
  };


  const toggleFileExpanded = (fileId) => {
    setExpandedFiles((prev) => ({
      ...prev,
      [fileId]: !prev[fileId],
    }));
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência");
  };

  return (
    <div className="h-screen flex flex-col bg-nude-50 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 bg-white border-b border-nude-200 flex items-center justify-between">
        <div>
          <div className="text-xs tracking-widest uppercase text-gold-600 font-semibold">
            Lovable-Style
          </div>
          <h1 className="font-display font-bold text-2xl flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-gold-600" />
            AI Builder
          </h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex gap-4 p-6">
        {/* Left: Form & Progress */}
        <div className="flex flex-col w-96 gap-4">
          {/* Input Form */}
          <Card className="p-4 flex flex-col gap-3">
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div>
                <label className="text-sm font-medium text-nude-700 mb-2 block">
                  Descreva seu projeto:
                </label>
                <Textarea
                  placeholder="Ex: Criar um componente React para um formulário de login com validação, tema dark e integração com API..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={loading}
                  className="min-h-24 resize-none"
                />
              </div>
              <Button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="bg-gold-600 hover:bg-gold-700 text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Gerando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Gerar Plano
                  </>
                )}
              </Button>
            </form>
          </Card>

          {/* Progress Events */}
          {progressEvents.length > 0 && (
            <Card className="p-4 flex flex-col gap-2">
              <h3 className="font-medium text-nude-900 text-sm">Progresso:</h3>
              <ScrollArea ref={scrollRef} className="h-48 pr-4">
                <div className="space-y-2">
                  {progressEvents.map((event, idx) => {
                    const eventMeta = PROGRESS_EVENTS[event.type] || {
                      label: event.type,
                      icon: "•",
                      color: "gray",
                    };
                    return (
                      <div key={idx} className="flex items-start gap-2 text-xs">
                        <span className="text-lg">{eventMeta.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-nude-900">
                            {eventMeta.label}
                          </div>
                          {event.message && (
                            <div className="text-nude-600 truncate">
                              {event.message}
                            </div>
                          )}
                          <div className="text-nude-400 text-[10px]">
                            {event.timestamp?.toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </Card>
          )}
        </div>

        {/* Right: Generated Plan Preview */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          {generatedPlan ? (
            <>
              {/* Plan Summary */}
              <Card className="p-4 flex-1 flex flex-col overflow-hidden border-gold-200 bg-gold-50/30">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-gold-600" />
                    <h2 className="font-semibold text-nude-900">Plano Gerado</h2>
                  </div>
                  <Badge className="bg-gold-600">Preview (Read-Only)</Badge>
                </div>

                <ScrollArea className="flex-1 pr-4">
                  <div className="space-y-4">
                    {/* Overview */}
                    {generatedPlan.overview && (
                      <div>
                        <h3 className="font-medium text-nude-900 mb-2">
                          Visão Geral
                        </h3>
                        <p className="text-sm text-nude-700 whitespace-pre-wrap">
                          {generatedPlan.overview}
                        </p>
                      </div>
                    )}

                    <Separator />

                    {/* Files Preview */}
                    {Array.isArray(generatedPlan.files) && generatedPlan.files.length > 0 && (
                      <div>
                        <h3 className="font-medium text-nude-900 mb-3 flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          Arquivos ({generatedPlan.files.length})
                        </h3>
                        <div className="space-y-2">
                          {generatedPlan.files.map((file, idx) => (
                            <div
                              key={idx}
                              className="bg-white border border-nude-200 rounded-md overflow-hidden"
                            >
                              <button
                                onClick={() => toggleFileExpanded(idx)}
                                className="w-full flex items-center justify-between p-3 hover:bg-nude-50 transition-colors"
                              >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <FileText className="w-4 h-4 text-gold-600 shrink-0" />
                                  <span className="font-mono text-sm truncate">
                                    {file.path}
                                  </span>
                                </div>
                                {expandedFiles[idx] ? (
                                  <ChevronUp className="w-4 h-4 text-nude-500" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-nude-500" />
                                )}
                              </button>

                              {expandedFiles[idx] && (
                                <div className="border-t border-nude-200 bg-nude-50 p-3">
                                  <pre className="text-xs text-nude-700 overflow-x-auto max-h-48 overflow-y-auto font-mono">
                                    {file.content}
                                  </pre>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="mt-2 text-xs"
                                    onClick={() => copyToClipboard(file.content)}
                                  >
                                    <Copy className="w-3 h-3 mr-1" />
                                    Copiar
                                  </Button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <Separator />

                    {/* Next Steps */}
                    {Array.isArray(generatedPlan.next_steps) && generatedPlan.next_steps.length > 0 && (
                      <div>
                        <h3 className="font-medium text-nude-900 mb-2">
                          Próximos Passos
                        </h3>
                        <ul className="text-sm text-nude-700 space-y-1 list-disc list-inside">
                          {generatedPlan.next_steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                <div className="mt-4 pt-4 border-t border-nude-200 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      const planText = JSON.stringify(generatedPlan, null, 2);
                      copyToClipboard(planText);
                    }}
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar Plano
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar JSON
                  </Button>
                </div>

                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-xs text-blue-800">
                    <strong>ℹ️ Modo Preview:</strong> Os arquivos gerados são visualizáveis,
                    mas não serão aplicados ao projeto automaticamente. Copie o conteúdo para
                    começar a implementação.
                  </p>
                </div>
              </Card>
            </>
          ) : (
            <Card className="flex-1 flex flex-col items-center justify-center text-center p-8 border-dashed border-nude-300">
              <Sparkles className="w-12 h-12 text-gold-300 mb-4" />
              <h3 className="font-display font-semibold text-lg text-nude-900 mb-2">
                Pronto para começar?
              </h3>
              <p className="text-nude-600 text-sm max-w-sm">
                Digite uma descrição do seu projeto no painel ao lado e clique em "Gerar
                Plano" para ver o AI Builder em ação.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
