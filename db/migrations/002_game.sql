create table solves (
  user_id text not null references "user" (id) on delete cascade,
  challenge_id text not null,
  solved_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

-- One row per limited action and player, counting requests in the current window.
create table rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);
