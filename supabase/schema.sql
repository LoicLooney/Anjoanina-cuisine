-- Anjoanina'cuisine : schéma de la base Supabase
-- À coller en entier dans Supabase > SQL Editor > New query, puis "Run".
-- Le script peut être relancé sans danger (il ne supprime aucune donnée).

-- ---------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------

create table if not exists public.produits (
  id          bigint generated always as identity primary key,
  nom         text    not null,
  categorie   text    not null check (categorie in ('menu', 'jus')),
  description text,
  prix        integer check (prix is null or prix >= 0),
  photo       text,
  disponible  boolean not null default true,
  constraint prix_menu_obligatoire check (categorie <> 'menu' or prix is not null)
);

-- Une seule ligne « menu » au maximum
create unique index if not exists produits_un_seul_menu
  on public.produits (categorie) where categorie = 'menu';

create table if not exists public.commandes (
  id                bigint generated always as identity primary key,
  date_commande     timestamptz not null default now(),
  nom_client        text    not null check (length(trim(nom_client)) between 1 and 120),
  facebook          text    check (facebook is null or length(facebook) <= 200),
  telephone         text    not null check (telephone ~ '^03[23478][0-9]{7}$'),
  adresse_livraison text    not null check (length(trim(adresse_livraison)) between 1 and 300),
  nombre_menus      integer not null check (nombre_menus between 1 and 10),
  prix_total        integer not null check (prix_total >= 0),
  statut            text    not null default 'nouvelle'
                    check (statut in ('nouvelle', 'confirmée', 'livrée', 'annulée'))
);

create index if not exists commandes_date_idx   on public.commandes (date_commande desc);
create index if not exists commandes_statut_idx on public.commandes (statut);

create table if not exists public.lignes_commande (
  id            bigint generated always as identity primary key,
  commande_id   bigint  not null references public.commandes (id) on delete cascade,
  garniture     text[]  not null check (cardinality(garniture) >= 1
                  and garniture <@ array['oignons caramélisés', 'salade']),
  viande        text[]  not null check (cardinality(viande) >= 1
                  and viande <@ array['jambon', 'poulet']),
  -- Plus de choix de sauce : colonne gardée vide pour les nouvelles commandes
  sauce         text[]  default '{}',
  crudites      boolean not null,
  -- Jus : mélange de 1 à 3 fruits, noms copiés au moment de la commande
  jus           text[],
  -- Ancien format (un seul jus) : gardé pour les premières commandes
  jus_id        bigint  references public.produits (id),
  prix_unitaire integer not null check (prix_unitaire >= 0),
  constraint lignes_commande_jus_present check (jus_id is not null or cardinality(jus) >= 1)
);

create index if not exists lignes_commande_commande_idx on public.lignes_commande (commande_id);

-- Blocage des connexions admin après 5 essais ratés (15 minutes)
create table if not exists public.tentatives_connexion (
  cle                text primary key,
  echecs             integer not null default 0,
  derniere_tentative timestamptz not null default now(),
  bloque_jusqua      timestamptz
);

-- ---------------------------------------------------------------
-- 2. Sécurité : RLS activé, aucune règle publique.
--    Seule la clé service_role (côté serveur) lit et écrit.
-- ---------------------------------------------------------------

alter table public.produits             enable row level security;
alter table public.commandes            enable row level security;
alter table public.lignes_commande      enable row level security;
alter table public.tentatives_connexion enable row level security;

revoke all on public.produits, public.commandes, public.lignes_commande, public.tentatives_connexion
  from anon, authenticated;

-- Droits explicites pour la clé secrète (utile si « exposer automatiquement
-- les nouvelles tables » est désactivé dans Data API)
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.produits, public.commandes, public.lignes_commande, public.tentatives_connexion
  to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------
-- 3. Enregistrement d'une commande en une seule transaction.
--    Revérifie le prix, les jus et les options côté base.
-- ---------------------------------------------------------------

create or replace function public.creer_commande(
  p_nom_client        text,
  p_facebook          text,
  p_telephone         text,
  p_adresse_livraison text,
  p_lignes            jsonb
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prix        integer;
  v_nombre      integer;
  v_commande_id bigint;
  v_ligne       jsonb;
  v_ids         bigint[];
  v_jus         text[];
begin
  select prix into v_prix from produits where categorie = 'menu' limit 1;
  if v_prix is null then
    raise exception 'Prix du menu introuvable';
  end if;

  if jsonb_typeof(p_lignes) <> 'array' then
    raise exception 'Lignes invalides';
  end if;
  v_nombre := jsonb_array_length(p_lignes);
  if v_nombre < 1 or v_nombre > 10 then
    raise exception 'Une commande contient de 1 à 10 menus';
  end if;

  insert into commandes (nom_client, facebook, telephone, adresse_livraison, nombre_menus, prix_total)
  values (trim(p_nom_client), nullif(trim(coalesce(p_facebook, '')), ''), p_telephone,
          trim(p_adresse_livraison), v_nombre, v_nombre * v_prix)
  returning id into v_commande_id;

  for v_ligne in select * from jsonb_array_elements(p_lignes) loop
    -- Fruits du jus : tous doivent exister et être disponibles
    if jsonb_typeof(v_ligne -> 'jus') <> 'array' then
      raise exception 'Jus indisponible';
    end if;
    select array_agg(distinct x::bigint) into v_ids
      from jsonb_array_elements_text(v_ligne -> 'jus') as x;
    select array_agg(p.nom order by p.id) into v_jus
      from produits p
      where p.categorie = 'jus' and p.disponible and p.id = any (v_ids);
    if v_ids is null or v_jus is null or cardinality(v_jus) <> cardinality(v_ids) then
      raise exception 'Jus indisponible';
    end if;

    insert into lignes_commande (commande_id, garniture, viande, sauce, crudites, jus, prix_unitaire)
    values (
      v_commande_id,
      array(select jsonb_array_elements_text(v_ligne -> 'garniture')),
      array(select jsonb_array_elements_text(v_ligne -> 'viande')),
      array(select jsonb_array_elements_text(v_ligne -> 'sauce')),
      (v_ligne ->> 'crudites')::boolean,
      v_jus,
      v_prix
    );
  end loop;

  return v_commande_id;
end;
$$;

revoke all on function public.creer_commande(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.creer_commande(text, text, text, text, jsonb) to service_role;

-- ---------------------------------------------------------------
-- 4. Espace de stockage des photos (lecture publique)
-- ---------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do update set public = true;
