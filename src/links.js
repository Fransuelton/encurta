import { randomInt } from "node:crypto";
import { pool } from "./db.js";

const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 7;
const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;
const RESERVED = new Set(["links", "health"]);
const UNIQUE_VIOLATION = "23505";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function generateCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

export function validateUrl(value) {
  if (typeof value !== "string" || value.length > 2048) {
    throw new HttpError(422, "url deve ser um texto de até 2048 caracteres");
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new HttpError(422, "url inválida");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new HttpError(422, "url deve começar com http:// ou https://");
  }
  return parsed.href;
}

export function validateCode(value) {
  if (typeof value !== "string" || !CODE_PATTERN.test(value)) {
    throw new HttpError(422, "code deve ter 3–32 caracteres: letras, números, _ ou -");
  }
  if (RESERVED.has(value.toLowerCase())) {
    throw new HttpError(422, `code "${value}" é reservado`);
  }
  return value;
}

export async function createLink({ url, code }) {
  // Código escolhido pelo usuário: uma tentativa só; se já existe, é conflito.
  // Código gerado: colisão é raríssima, mas tentamos de novo algumas vezes.
  const attempts = code ? 1 : 5;

  for (let i = 0; i < attempts; i++) {
    try {
      const { rows } = await pool.query(
        `insert into links (code, url) values ($1, $2)
         returning code, url, clicks, created_at`,
        [code ?? generateCode(), url],
      );
      return rows[0];
    } catch (err) {
      if (err.code !== UNIQUE_VIOLATION) throw err;
      if (code) throw new HttpError(409, `code "${code}" já está em uso`);
    }
  }
  throw new Error("Não foi possível gerar um código único");
}

export async function findLink(code) {
  const { rows } = await pool.query(
    "select code, url, clicks, created_at from links where code = $1",
    [code],
  );
  return rows[0] ?? null;
}

// Busca e conta o clique numa única query atômica (sem corrida entre ler e somar).
export async function registerClick(code) {
  const { rows } = await pool.query(
    "update links set clicks = clicks + 1 where code = $1 returning url",
    [code],
  );
  return rows[0]?.url ?? null;
}
