CREATE TABLE public.users (
  id serial PRIMARY KEY,
  name varchar NOT NULL,
  age int NOT NULL,
  address jsonb NULL,
  additional_info jsonb NULL
);
