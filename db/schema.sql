create table if not exists links (
  id         bigint generated always as identity primary key,
  code       text not null unique
               check (code ~ '^[A-Za-z0-9_-]{3,32}$'),
  url        text not null
               check (char_length(url) <= 2048),
  clicks     bigint not null default 0,
  created_at timestamptz not null default now()
);
-- "unique" em code já cria o índice usado no redirect (where code = $1).
