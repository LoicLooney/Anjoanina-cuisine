# Cahier des charges – Anjoanina'cuisine (v2)

10 décembre 2026

## 1. Présentation du projet

Anjoanina'cuisine est une plateforme web simple pour commander des menus faits maison : un sandwich composé par le client et un jus, à 20 000 Ar le menu. Une commande peut contenir jusqu'à 10 menus, chacun avec sa propre composition.

L'objectif est de faire goûter la cuisine à un premier cercle de clients et de recevoir les commandes de façon organisée, sans messages éparpillés. La plateforme ne gère pas le paiement : elle prend la commande et enregistre les informations du client dans une base de données.

Objectifs :

- permettre au client de composer un ou plusieurs menus en quelques clics ;
- récupérer ses coordonnées pour le contacter et le livrer ;
- enregistrer chaque commande dans une base de données consultable ;
- mettre le site en ligne gratuitement sur Vercel pendant la phase de test.

## 2. Utilisateurs et parcours de commande

Le site a deux types d'utilisateurs : le client, qui commande sans créer de compte, et l'administrateur, qui gère les commandes depuis un espace protégé.

Tout le parcours client se fait sur une seule page, lue de haut en bas :

1. **Composition du menu** : le client compose son sandwich (garniture, viande, sauce, crudités) et choisit un jus.
2. **Ajout du menu** : le bouton « Ajouter ce menu » place le menu dans la liste de la commande et réinitialise la composition pour le suivant. Chaque menu de la liste peut être modifié ou supprimé. Le total s'affiche en direct. Maximum 10 menus.
3. **Coordonnées** : le client remplit son nom, son nom Facebook (facultatif), son numéro de téléphone et son adresse de livraison.
4. **Récapitulatif** : le bouton « Valider » ouvre une fenêtre avec la liste des menus, les coordonnées et le prix total. Le client peut revenir modifier ou cliquer sur « Confirmer ».
5. **Confirmation** : un message indique que la commande est enregistrée et que le client sera contacté.

## 3. Fonctionnalités attendues

Le sandwich n'est pas choisi dans une liste : le client le compose à partir des options ci-dessous. La salade (garniture) et les crudités sont deux éléments différents. Le fromage est toujours inclus dans le sandwich : ce n'est pas une option, et le site l'indique au-dessus de la composition (« Fromage fondu inclus »). Le prix du menu reste de 20 000 Ar quelles que soient les options : un choix double, y compris jambon et poulet, n'entraîne aucun supplément.

| Choix | Options | Type de sélection | Règle |
| --- | --- | --- | --- |
| Garniture | Oignons caramélisés, salade | Cases à cocher | Au moins une, les deux possibles |
| Viande | Jambon, poulet | Cases à cocher | Au moins une, les deux possibles |
| Sauce | Mayonnaise, ketchup | Cases à cocher | Au moins une, les deux possibles |
| Crudités | Avec, sans | Boutons radio | Une seule réponse obligatoire |

Les options du sandwich sont définies dans le code. Le prix du menu et la liste des jus sont lus dans la base.

| N° | Fonctionnalité | Description | Priorité |
| --- | --- | --- | --- |
| F1 | Composition du sandwich | Garniture, viande et sauce en cases à cocher ; crudités en boutons radio (avec / sans). Prix du menu affiché depuis la base : 20 000 Ar, jus compris | Obligatoire |
| F2 | Affichage des jus | Liste avec photo et nom, uniquement les jus disponibles ; le jus est compris dans le menu, sans prix séparé | Obligatoire |
| F3 | Plusieurs menus | Bouton « Ajouter ce menu » ; liste des menus ajoutés, chacun modifiable ou supprimable ; maximum 10 menus par commande ; total mis à jour en direct | Obligatoire |
| F4 | Formulaire client | Nom, nom Facebook (facultatif), téléphone et adresse de livraison | Obligatoire |
| F5 | Contrôle des champs | Au moins une option par choix et un jus par menu ; au moins un menu ; nom, téléphone et adresse obligatoires ; téléphone malgache valide (voir ci-dessous). Messages d'erreur sous le champ concerné | Obligatoire |
| F6 | Récapitulatif | Fenêtre ouverte par « Valider » : détail de chaque menu, coordonnées, prix total ; boutons « Modifier » et « Confirmer » | Obligatoire |
| F7 | Enregistrement | La commande confirmée est enregistrée avec la date et l'heure ; le serveur revérifie toutes les règles, la disponibilité des jus et recalcule le total | Obligatoire |
| F8 | Confirmation | Message de remerciement après l'enregistrement | Obligatoire |

Format du téléphone accepté : numéros commençant par 032, 033, 034, 037 ou 038, avec ou sans espaces (034 12 345 67), ou au format international +261 34 12 345 67. Le numéro est enregistré sous une forme unique, par exemple 0341234567.

## 4. Espace administrateur

L'espace administrateur n'est pas visible pour les clients. On y accède par un élément discret du pied de page, par exemple le symbole ©, ou directement par l'adresse /admin.

Une commande passe par quatre statuts : **nouvelle** (par défaut), **confirmée** (le client a été contacté), **livrée** ou **annulée**. Le statut se change en un clic et reste modifiable à tout moment, pour corriger une erreur.

| N° | Fonctionnalité | Description | Priorité |
| --- | --- | --- | --- |
| A1 | Bouton caché | Élément discret du pied de page menant à la connexion ; page aussi accessible par /admin | Obligatoire |
| A2 | Connexion | Identifiant et mot de passe ; message d'erreur en cas de saisie incorrecte | Obligatoire |
| A3 | Commandes à traiter | Écran principal : toutes les commandes au statut « nouvelle » ou « confirmée », quelle que soit leur date, les plus récentes en haut. Compteur « X commandes à traiter » en haut de page. Chaque commande montre ses menus, le total et les coordonnées du client | Obligatoire |
| A4 | Changement de statut | Passer une commande à nouvelle, confirmée, livrée ou annulée en un clic, retour en arrière possible | Obligatoire |
| A5 | Historique des commandes | Toutes les commandes, avec filtre par date et par statut, et recherche par nom ou numéro de téléphone | Obligatoire |
| A6 | Appel rapide | Numéro de téléphone cliquable pour appeler le client | Optionnel |
| A7 | Déconnexion | Bouton pour fermer la session | Obligatoire |

Il n'y a pas de notification : l'administrateur consulte l'écran « Commandes à traiter » régulièrement. L'identifiant et le mot de passe sont enregistrés dans les variables d'environnement de Vercel, jamais dans le code ni dans ce document.

## 5. Données enregistrées dans la base

La base contient trois tables : `produits` (le prix du menu et les jus), `commandes` (le client et le total) et `lignes_commande` (un enregistrement par menu commandé).

### Table produits

| Champ | Type | Rôle |
| --- | --- | --- |
| id | identifiant | Numéro unique du produit |
| nom | texte | Nom du jus, ou « Menu » pour la ligne qui porte le prix |
| categorie | texte | « menu » (une seule ligne) ou « jus » |
| description | texte | Courte description |
| prix | nombre | Prix du menu en Ariary (20 000) ; vide pour les jus |
| photo | lien | Adresse de l'image ; la photo du menu sert aussi à l'aperçu Facebook |
| disponible | oui/non | Retire un jus du site sans le supprimer |

### Table commandes

| Champ | Type | Rôle |
| --- | --- | --- |
| id | identifiant | Numéro unique de la commande |
| date_commande | date et heure | Remplie automatiquement |
| nom_client | texte | Nom du client |
| facebook | texte | Nom ou lien du profil Facebook (facultatif) |
| telephone | texte | Numéro normalisé, par exemple 0341234567 |
| adresse_livraison | texte | Lieu où livrer |
| nombre_menus | nombre | De 1 à 10 |
| prix_total | nombre | Total en Ariary |
| statut | texte | « nouvelle », « confirmée », « livrée » ou « annulée » ; « nouvelle » par défaut |

### Table lignes_commande

| Champ | Type | Rôle |
| --- | --- | --- |
| id | identifiant | Numéro unique de la ligne |
| commande_id | identifiant | Commande à laquelle appartient le menu |
| garniture | liste | « oignons caramélisés », « salade » ou les deux |
| viande | liste | « jambon », « poulet » ou les deux |
| sauce | liste | « mayonnaise », « ketchup » ou les deux |
| crudites | oui/non | Avec ou sans crudités |
| jus_id | identifiant | Jus choisi pour ce menu |
| prix_unitaire | nombre | Prix du menu au moment de la commande |

Le total est calculé côté serveur : nombre de menus × prix du menu lu dans la base. Le client ne peut donc pas le modifier, et le prix peut changer plus tard sans toucher au code. Le prix enregistré dans chaque ligne garde la trace du prix payé, même si le menu change de prix ensuite.

Les données des clients sont conservées sans limite de durée pour cette première version.

## 6. Contraintes techniques

| Élément | Choix | Raison |
| --- | --- | --- |
| Framework | Next.js | Pages et routes serveur dans un seul projet, déploiement direct sur Vercel |
| Mise en forme | Tailwind CSS | Rapide à écrire et adapté au mobile |
| Base de données | Supabase, PostgreSQL | Offre gratuite, tableau de bord pour lire les commandes, stockage des photos |
| Hébergement | Vercel, offre Hobby | Gratuit, mise en ligne automatique à chaque envoi sur GitHub |
| Gestion du code | GitHub | Lié à Vercel pour le déploiement |

### Règles de sécurité

- Les clés secrètes de Supabase restent dans les variables d'environnement de Vercel, jamais dans le code.
- Le navigateur n'a aucun accès direct à la base. Les règles de sécurité Supabase (RLS) bloquent toute lecture et écriture publique sur `commandes` et `lignes_commande`.
- L'enregistrement d'une commande et la lecture des produits passent par des routes serveur, qui utilisent la clé secrète.
- Le serveur revérifie chaque commande : options valides, au moins une option par choix, jus existant et disponible, 1 à 10 menus, téléphone valide, total recalculé.
- Les photos sont stockées dans un espace Supabase en lecture publique.
- Le site reste utilisable avec une connexion mobile lente : images compressées et pages légères.

### Espace administrateur

- L'identifiant et le mot de passe sont vérifiés côté serveur.
- Après connexion, l'administrateur reçoit un cookie de session sécurisé (HttpOnly, Secure), signé avec un secret stocké dans les variables d'environnement. La session expire après 8 heures.
- Après 5 essais de connexion ratés, les tentatives sont bloquées pendant 15 minutes.
- Toutes les pages et routes sous /admin refusent l'accès sans session valide.
- Seul le serveur, avec la clé secrète de Supabase, peut lire et modifier les commandes.

### Variables d'environnement

| Nom | Contenu |
| --- | --- |
| SUPABASE_URL | Adresse du projet Supabase |
| SUPABASE_SERVICE_ROLE_KEY | Clé secrète, utilisée uniquement côté serveur |
| ADMIN_USERNAME | Identifiant administrateur |
| ADMIN_PASSWORD | Mot de passe administrateur |
| SESSION_SECRET | Secret de signature du cookie de session |

## 7. Design et ergonomie

Le site est d'abord pensé pour le mobile, car la plupart des clients arriveront depuis un lien partagé sur Facebook. Il est ensuite adapté à l'ordinateur.

- Le nom Anjoanina'cuisine apparaît en haut de la page, dans l'onglet du navigateur et dans l'aperçu du lien Facebook (titre, description et photo du menu via les balises Open Graph).
- Une seule page : photo du menu et prix, composition du sandwich, choix du jus, liste des menus ajoutés, formulaire, bouton « Valider ».
- Le récapitulatif s'ouvre dans une fenêtre par-dessus la page.
- De grands boutons et cases faciles à toucher.
- Les options cochées et le jus choisi sont mis en évidence par une bordure ou une couleur.
- Les prix sont affichés en Ariary, par exemple 20 000 Ar.
- Le site est en français.
- Les messages d'erreur sont clairs et placés sous le champ concerné.

Photo du menu, affichée en haut de la page et dans l'aperçu Facebook (fichier `public/images/menu.webp`) :

![Sandwich et jus du menu Anjoanina'cuisine](../public/images/menu.webp)

Les couleurs reposent sur le beige, qui donne une ambiance chaleureuse et fait penser au pain.

| Usage | Couleur | Code |
| --- | --- | --- |
| Fond principal | Beige clair | #F5EFE6 |
| Cartes et formulaire | Beige très clair | #FBF8F3 |
| Bordures et séparations | Beige moyen | #E3D5C1 |
| Boutons et sélection | Brun caramel | #A0673A |
| Texte | Brun foncé | #3E2C1E |

Le brun caramel sert aux fonds de boutons avec du texte blanc et aux bordures de sélection. Il n'est pas utilisé pour du texte sur fond beige, où il manque de contraste ; le texte reste en brun foncé. Les codes sont indicatifs et pourront être ajustés pendant le développement.

## 8. Hors périmètre, risques acceptés et livrables

### Hors périmètre

Cette première version ne comprend pas :

- le paiement en ligne, réglé à la livraison ou par mobile money en dehors du site ;
- les comptes clients et l'historique de commandes côté client ;
- les notifications automatiques par SMS, e-mail ou Messenger ;
- les jus vendus seuls, hors menu ;
- la modification des options du sandwich sans toucher au code.

### Risques acceptés pour la phase de test

| Risque | Décision |
| --- | --- |
| L'offre Vercel Hobby est réservée à un usage non commercial | Accepté pendant le test avec un premier cercle de clients ; passage à un hébergement conforme si l'activité démarre |
| Supabase gratuit met le projet en pause après environ une semaine sans activité | Réactivation à la main depuis le tableau de bord Supabase si le site ne répond plus |
| Pas de notification des nouvelles commandes | L'administrateur consulte l'écran « Commandes à traiter » régulièrement |

### Livrables

- [ ] le code source du projet sur GitHub ;
- [ ] la base Supabase avec les tables produits, commandes et lignes_commande, et les règles de sécurité actives ;
- [ ] le menu de départ : la ligne « Menu » à 20 000 Ar avec sa photo, les jus et leurs photos ;
- [ ] les variables d'environnement configurées sur Vercel ;
- [ ] le site en ligne sur Vercel avec son adresse publique ;
- [ ] l'espace administrateur en ligne, avec connexion, commandes à traiter, changement de statut et historique ;
- [ ] une commande test de plusieurs menus passée de bout en bout, visible dans la base et dans l'espace administrateur.
