import { useEffect, useState } from "react";
import { DEBUG_INSTRUCTION_PREFIX } from "@/components/debugInstruction";

/**
 * DebugErrorThrower
 *
 * Escuta "lovable-debug-error" e relança como erro fatal de runtime
 * para acionar o overlay global da Lovable + botão "Try to Fix".
 * NÃO envolver em ErrorBoundary/Suspense.
 */
export const DebugErrorThrower = () => {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (typeof detail === "string" && detail.length > 0) {
        setMessage(detail);
      }
    };
    window.addEventListener("lovable-debug-error", handler as EventListener);
    return () => window.removeEventListener("lovable-debug-error", handler as EventListener);
  }, []);

  if (message) {
    const isDebugInstruction = message.startsWith(DEBUG_INSTRUCTION_PREFIX);
    const isAiBuilderConnectivityInstruction =
      /AI Builder|Ollama|Backend indisponível|ai-builder|localhost:8000|Chamando Ollama/i.test(message);

    if (isDebugInstruction && isAiBuilderConnectivityInstruction) {
      console.warn("AI Builder debug instruction ignored to avoid blank screen:", message);
      return null;
    }

    throw new Error(message);
  }

  return null;
};

export default DebugErrorThrower;
