import express from "express";
import { pool } from "./db.js";
import {
  HttpError,
  createLink,
  findLink,
  registerClick,
  validateCode,
  validateUrl,
} from "./links.js";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const toJson = (link) => ({ ...link, short_url: `${BASE_URL}/${link.code}` });

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  app.get("/health", async (_req, res) => {
    await pool.query("select 1");
    res.json({ ok: true });
  });

  app.post("/links", async (req, res) => {
    const url = validateUrl(req.body?.url);
    const code = req.body?.code === undefined ? undefined : validateCode(req.body.code);
    const link = await createLink({ url, code });
    res.status(201).location(`/links/${link.code}`).json(toJson(link));
  });

  app.get("/links/:code", async (req, res) => {
    const link = await findLink(req.params.code);
    if (!link) throw new HttpError(404, "link não encontrado");
    res.json(toJson(link));
  });

  // Tem que vir por último entre as rotas: captura qualquer /:code.
  app.get("/:code", async (req, res) => {
    const url = await registerClick(req.params.code);
    if (!url) throw new HttpError(404, "link não encontrado");
    res.redirect(302, url);
  });

  app.use((_req, _res, next) => next(new HttpError(404, "rota não encontrada")));

  // Express 5 já encaminha para cá os erros lançados em handlers async.
  app.use((err, _req, res, _next) => {
    const status = err.status ?? err.statusCode ?? 500;
    if (status >= 500) console.error(err);
    const message =
      err.type === "entity.parse.failed" ? "JSON inválido"
      : status >= 500 ? "erro interno"
      : err.message;
    res.status(status).json({ error: message });
  });

  return app;
}
