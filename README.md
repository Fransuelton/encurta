# encurta

Encurtador de links enxuto com **Node.js**, **Express 5** e **PostgreSQL**: SQL escrito à mão, sem ORM e sem etapa de build.

## Rodando

Requer Node 22+ e Docker.

```sh
cp .env.example .env
npm install
docker compose up -d   # Postgres na porta 5433, já com a tabela criada
npm run dev            # http://localhost:3000
```

## API

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/links` | `201` cria um link. Body: `{ "url": "https://...", "code"?: "meu-link" }` |
| `GET` | `/links/:code` | `200` dados do link e total de cliques |
| `GET` | `/:code` | `302` redireciona para a URL e conta o clique |
| `GET` | `/health` | `200` servidor e banco no ar |

Sem `code`, o servidor gera um código de 7 caracteres. Erros respondem `{ "error": "..." }` com `400`, `404`, `409` ou `422`.

```sh
curl -i -X POST localhost:3000/links -H 'content-type: application/json' \
  -d '{"url":"https://example.com","code":"teste"}'
curl -i localhost:3000/teste
```

## Bruno

A pasta [`bruno/`](bruno) é uma collection do [Bruno](https://www.usebruno.com) com todos os endpoints e testes. Abra a pasta no Bruno, selecione o environment `local` e rode a collection.

## Estrutura

```
db/schema.sql   tabela links (roda na primeira subida do banco)
src/db.js       pool de conexões
src/links.js    validação e queries
src/app.js      rotas e tratamento de erros
src/server.js   inicialização e desligamento limpo
```
