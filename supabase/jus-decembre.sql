-- Vente de décembre : le jus devient un mélange de 1, 2 ou 3 fruits
-- (Citron, Mangue, Ananas), et il n'y a plus de choix de sauce.
-- À lancer UNE fois dans Supabase > SQL Editor, sur une base créée avec
-- l'ancien schema.sql. Peut être relancé sans danger.

-- 1. Chaque menu enregistre la liste des fruits de son jus
alter table public.lignes_commande add column if not exists jus text[];
alter table public.lignes_commande alter column jus_id drop not null;

alter table public.lignes_commande drop constraint if exists lignes_commande_jus_present;
alter table public.lignes_commande add constraint lignes_commande_jus_present
  check (jus_id is not null or cardinality(jus) >= 1);

-- 1 bis. Plus de choix de sauce : la colonne reste (premières commandes) mais peut être vide
alter table public.lignes_commande drop constraint if exists lignes_commande_sauce_check;
alter table public.lignes_commande alter column sauce drop not null;
alter table public.lignes_commande alter column sauce set default '{}';

-- 2. Enregistrement d'une commande avec les fruits choisis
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

-- 3. Les fruits proposés : Citron, Mangue, Ananas. Les autres sont retirés du site
--    (pas supprimés : d'anciennes commandes test peuvent y renvoyer).
update public.produits
set disponible = false
where categorie = 'jus' and nom not in ('Citron', 'Mangue', 'Ananas');

insert into public.produits (nom, categorie, description, prix, photo, disponible)
select v.nom, 'jus', v.description, null, null, true
from (values
  ('Citron', 'Frais et acidulé'),
  ('Mangue', 'Mûre et onctueuse'),
  ('Ananas', 'Doux et parfumé')
) as v(nom, description)
where not exists (select 1 from public.produits p where p.categorie = 'jus' and p.nom = v.nom);

update public.produits p
set description = v.description, disponible = true
from (values
  ('Citron', 'Frais et acidulé'),
  ('Mangue', 'Mûre et onctueuse'),
  ('Ananas', 'Doux et parfumé')
) as v(nom, description)
where p.categorie = 'jus' and p.nom = v.nom;

-- Vérification : doit afficher Citron, Mangue, Ananas
select id, nom, description from public.produits where categorie = 'jus' and disponible order by id;
