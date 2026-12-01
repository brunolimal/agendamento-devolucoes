"use client";

// Último recurso: erro no layout raiz. Precisa trazer <html> e <body> próprios e não depende do CSS do app.
export default function ErroGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "4rem 1rem", textAlign: "center", color: "#0f172a" }}>
        <h1>Algo deu errado</h1>
        <p role="alert">Não foi possível carregar o sistema agora. Tente de novo em instantes.</p>
        <button
          type="button"
          onClick={reset}
          style={{ padding: "0.75rem 1.5rem", fontSize: "1rem", fontWeight: 600, borderRadius: "0.75rem", border: 0, background: "#0f766e", color: "#fff" }}
        >
          Tentar de novo
        </button>
      </body>
    </html>
  );
}
