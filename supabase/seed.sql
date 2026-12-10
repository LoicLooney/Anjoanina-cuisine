-- Anjoanina'cuisine : menu de départ
-- À lancer une fois, APRÈS schema.sql (Supabase > SQL Editor).
-- Les jus ci-dessous sont des exemples : changez les noms et descriptions
-- ici ou plus tard dans Table Editor > produits.

-- La ligne « Menu » : porte le prix (20 000 Ar) et la photo de l'aperçu Facebook.
-- La photo pointe vers le fichier du site (public/images/menu.webp) ;
-- vous pouvez la remplacer par une adresse du stockage Supabase.
insert into public.produits (nom, categorie, description, prix, photo, disponible)
select 'Menu', 'menu', 'Un sandwich composé à votre goût et un jus', 20000, '/images/menu.webp', true
where not exists (select 1 from public.produits where categorie = 'menu');

-- Les jus (sans prix : compris dans le menu).
-- photo : laissez vide pour l'instant, puis collez l'adresse publique
-- de chaque photo envoyée dans Storage > photos.
insert into public.produits (nom, categorie, description, prix, photo, disponible)
select v.nom, 'jus', v.description, null, null, true
from (values
  ('Fraise',     'Fraises mixées, bien frais'),
  ('Mangue',     'Mangue mûre, texture onctueuse'),
  ('Grenadelle', 'Fruit de la passion, acidulé'),
  ('Ananas',     'Ananas pressé'),
  ('Goyave',     'Goyave rose, doux et parfumé')
) as v(nom, description)
where not exists (select 1 from public.produits p where p.categorie = 'jus' and p.nom = v.nom);
