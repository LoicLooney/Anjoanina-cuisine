# Anjoanina'cuisine

Site de commande de menus (sandwich composé + jus, 20 000 Ar) : Next.js 16, Tailwind CSS 4, Supabase, hébergé sur Vercel.
Cahier des charges : [docs/cahier-des-charges.md](docs/cahier-des-charges.md).

## Structure

| Chemin | Rôle |
| --- | --- |
| `app/page.tsx`, `app/commande.tsx` | Page client : composition, liste des menus, coordonnées, récapitulatif, confirmation |
| `app/api/commandes/route.ts` | Route serveur qui revérifie et enregistre la commande |
| `app/admin/…` | Connexion, commandes à traiter, historique, changement de statut, déconnexion |
| `lib/options.ts` | Options du sandwich (définies dans le code) |
| `lib/validation.ts` | Règles partagées navigateur / serveur, format du téléphone |
| `lib/session.ts`, `lib/tentatives.ts` | Cookie de session signé (8 h), blocage après 5 essais ratés (15 min) |
| `supabase/schema.sql` | Tables, RLS, fonction `creer_commande`, espace photos |
| `supabase/seed.sql` | Ligne « Menu » à 20 000 Ar et jus de départ |

## 1. Supabase

1. Créez un compte sur supabase.com, puis **New project** (région la plus proche : par exemple *West EU* ou *South Africa*). Notez le mot de passe de la base.
2. **SQL Editor → New query** : collez tout `supabase/schema.sql`, cliquez **Run**. Puis une nouvelle requête avec `supabase/seed.sql`, **Run**.
3. Vérifiez dans **Table Editor** : `produits` (1 ligne Menu + 5 jus), `commandes`, `lignes_commande`, `tentatives_connexion`, chacune marquée *RLS enabled*. Aucune « policy » n'est à ajouter : sans règle, le public n'a aucun accès.
4. **Jus** : dans `produits`, changez noms et descriptions selon vos vrais jus ; décochez `disponible` pour retirer un jus du site.
5. **Photos des jus** : **Storage → photos → Upload**, envoyez une photo par jus (JPEG/WebP, environ 800 px de large, moins de 150 Ko). Cliquez sur le fichier → **Get URL**, et collez cette adresse dans la colonne `photo` du jus. Même chose pour la ligne Menu si vous voulez une autre photo (l'aperçu Facebook l'utilise quand c'est une adresse complète `https://…`).
6. **Project Settings → API** (ou **API Keys**) : copiez
   - l'**URL du projet** → `SUPABASE_URL`
   - la clé **service_role** (ou *secret key*) → `SUPABASE_SERVICE_ROLE_KEY`. Elle ne doit jamais apparaître dans le code ni être partagée.

## 2. GitHub

Envoyez le projet sur `github.com/LoicLooney/Anjoanina-cuisine` (Git ou GitHub Desktop). Les fichiers `.env*.local` sont ignorés : aucun secret ne part sur GitHub.

## 3. Vercel

1. vercel.com → **Add New → Project** → importez le dépôt GitHub. Framework détecté : **Next.js**, aucun réglage de build à changer.
2. Avant **Deploy**, ouvrez **Environment Variables** et ajoutez (pour *Production*, *Preview* et *Development*) :

   | Nom | Valeur |
   | --- | --- |
   | `SUPABASE_URL` | URL du projet Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | clé service_role |
   | `ADMIN_USERNAME` | votre identifiant admin |
   | `ADMIN_PASSWORD` | un mot de passe long (16 caractères ou plus) |
   | `SESSION_SECRET` | 32 caractères aléatoires ou plus (voir ci-dessous) |

   Pour générer `SESSION_SECRET` :
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
3. **Deploy**. L'adresse publique ressemble à `https://anjoanina-cuisine.vercel.app`.
4. Si vous ajoutez ou changez une variable plus tard : **Deployments → … → Redeploy** pour qu'elle soit prise en compte.
5. (Facultatif) Avec un nom de domaine à vous, ajoutez `NEXT_PUBLIC_SITE_URL=https://votre-domaine` pour l'aperçu Facebook.

## 4. Test de bout en bout

1. Sur le site en ligne, composez 2 ou 3 menus différents, remplissez les coordonnées, **Valider → Confirmer**.
2. Supabase → **Table Editor → commandes** et **lignes_commande** : la commande et ses lignes apparaissent.
3. Cliquez le **©** du pied de page (ou allez sur `/admin`), connectez-vous : la commande est dans « Commandes à traiter ». Changez son statut, vérifiez l'**Historique**.
4. Collez l'adresse du site dans le [Partage Facebook (Sharing Debugger)](https://developers.facebook.com/tools/debug/) pour vérifier titre, description et photo.

## Développement local

```powershell
npm install
```
```powershell
Copy-Item .env.example .env.local
```
Remplissez `.env.local`, puis :
```powershell
npm run dev
```
Sans `SUPABASE_URL`, la page s'affiche en local avec un catalogue d'essai (l'enregistrement ne marche pas).

## À savoir

- **Supabase gratuit** met le projet en pause après environ une semaine sans activité : si le site affiche « Commandes momentanément indisponibles », ouvrez le tableau de bord Supabase et cliquez **Restore project**.
- **Changer le prix** : modifiez `prix` de la ligne Menu dans `produits`. Les anciennes commandes gardent leur prix (`prix_unitaire`).
- **Changer les options du sandwich** : `lib/options.ts` et les contraintes `check` de `lignes_commande` dans `supabase/schema.sql`.
