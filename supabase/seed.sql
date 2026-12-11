-- Anjoanina'cuisine : menu de départ
-- À lancer une fois, APRÈS schema.sql (Supabase > SQL Editor).

-- La ligne « Menu » : porte le prix (20 000 Ar) et la photo de l'aperçu Facebook.
insert into public.produits (nom, categorie, description, prix, photo, disponible)
select 'Menu', 'menu', 'Un sandwich composé à votre goût et un jus', 20000, '/images/menu.webp', true
where not exists (select 1 from public.produits where categorie = 'menu');

-- Les fruits du jus (sans prix : compris dans le menu).
-- Le client en choisit 1, 2 ou 3, mélangés dans son jus.
insert into public.produits (nom, categorie, description, prix, photo, disponible)
select v.nom, 'jus', v.description, null, null, true
from (values
  ('Citron', 'Frais et acidulé'),
  ('Mangue', 'Mûre et onctueuse'),
  ('Ananas', 'Doux et parfumé')
) as v(nom, description)
where not exists (select 1 from public.produits p where p.categorie = 'jus' and p.nom = v.nom);
