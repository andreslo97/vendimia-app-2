alter table public.daily_words
  add column if not exists image_url text;

comment on column public.daily_words.image_url is
  'Imagen de fondo exclusiva para la tarjeta Palabra del día; no depende del banner principal.';
