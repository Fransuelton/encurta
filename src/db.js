import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL não definida (copie .env.example para .env)");
}

// Pool: reaproveita conexões em vez de abrir uma por requisição.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

// Sem este handler, uma conexão ociosa que cai derruba o processo.
pool.on("error", (err) => {
  console.error("Erro numa conexão ociosa do pool:", err);
});
