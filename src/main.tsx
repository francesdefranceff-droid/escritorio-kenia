import { createRoot } from "react-dom/client";

function App() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 40, maxWidth: 640, margin: "0 auto" }}>
      <h1>Escritório Kênia Garcia</h1>
      <p>O conteúdo do app não foi encontrado nesta versão. Restaure uma versão anterior pelo Histórico.</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
