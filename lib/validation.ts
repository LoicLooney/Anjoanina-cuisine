// Règles partagées entre le navigateur et le serveur.
import {
  GARNITURES,
  MAX_MENUS,
  SAUCES,
  VIANDES,
  type Menu,
  type MenuValide,
} from "./options";

/**
 * Accepte 032, 033, 034, 037, 038 (avec ou sans espaces, points, tirets)
 * ou +261 / 261 suivi de 32…38. Renvoie la forme unique 0341234567, ou null.
 */
export function normaliserTelephone(saisie: string): string | null {
  let n = saisie.replace(/[\s.\-()]/g, "");
  if (n.startsWith("+261")) n = "0" + n.slice(4);
  else if (n.startsWith("00261")) n = "0" + n.slice(5);
  else if (n.startsWith("261") && n.length === 12) n = "0" + n.slice(3);
  return /^03[23478]\d{7}$/.test(n) ? n : null;
}

/** 0341234567 → 034 12 345 67 */
export function formaterTelephone(n: string): string {
  return n.length === 10 ? `${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}` : n;
}

export type ErreursMenu = Partial<Record<"garniture" | "viande" | "sauce" | "crudites" | "jus", string>>;

export function verifierMenu(menu: Menu, jusDisponibles: number[]): ErreursMenu {
  const e: ErreursMenu = {};
  if (menu.garniture.length === 0) e.garniture = "Choisissez au moins une garniture.";
  if (menu.viande.length === 0) e.viande = "Choisissez au moins une viande.";
  if (menu.sauce.length === 0) e.sauce = "Choisissez au moins une sauce.";
  if (menu.crudites === null) e.crudites = "Indiquez avec ou sans crudités.";
  if (menu.jus_id === null) e.jus = "Choisissez un jus.";
  else if (!jusDisponibles.includes(menu.jus_id)) e.jus = "Ce jus n'est plus disponible, choisissez-en un autre.";
  return e;
}

export type Client = {
  nom_client: string;
  facebook: string;
  telephone: string;
  adresse_livraison: string;
};

export type ErreursClient = Partial<Record<keyof Client, string>>;

export function verifierClient(c: Client): ErreursClient {
  const e: ErreursClient = {};
  if (!c.nom_client.trim()) e.nom_client = "Indiquez votre nom.";
  else if (c.nom_client.trim().length > 120) e.nom_client = "Le nom est trop long (120 caractères au plus).";
  if (c.facebook.trim().length > 200) e.facebook = "200 caractères au plus.";
  if (!c.telephone.trim()) e.telephone = "Indiquez votre numéro de téléphone.";
  else if (!normaliserTelephone(c.telephone))
    e.telephone = "Numéro invalide. Exemple : 034 12 345 67 ou +261 34 12 345 67.";
  if (!c.adresse_livraison.trim()) e.adresse_livraison = "Indiquez l'adresse de livraison.";
  else if (c.adresse_livraison.trim().length > 300) e.adresse_livraison = "L'adresse est trop longue (300 caractères au plus).";
  return e;
}

function sousEnsemble<T extends string>(valeur: unknown, permis: readonly T[]): T[] | null {
  if (!Array.isArray(valeur) || valeur.length === 0) return null;
  const vus = new Set<T>();
  for (const v of valeur) {
    if (typeof v !== "string" || !(permis as readonly string[]).includes(v)) return null;
    vus.add(v as T);
  }
  // Ordre fixe, sans doublon
  return permis.filter((p) => vus.has(p));
}

/** Contrôle serveur d'un corps de requête inconnu. */
export function lireCommande(
  corps: unknown,
  jusDisponibles: number[],
): { ok: true; client: Client & { telephone: string }; menus: MenuValide[] } | { ok: false; erreur: string } {
  if (!corps || typeof corps !== "object") return { ok: false, erreur: "Commande illisible." };
  const c = corps as Record<string, unknown>;
  const client: Client = {
    nom_client: typeof c.nom_client === "string" ? c.nom_client : "",
    facebook: typeof c.facebook === "string" ? c.facebook : "",
    telephone: typeof c.telephone === "string" ? c.telephone : "",
    adresse_livraison: typeof c.adresse_livraison === "string" ? c.adresse_livraison : "",
  };
  const erreursClient = verifierClient(client);
  const premiere = Object.values(erreursClient)[0];
  if (premiere) return { ok: false, erreur: premiere };

  if (!Array.isArray(c.menus) || c.menus.length === 0) return { ok: false, erreur: "Ajoutez au moins un menu." };
  if (c.menus.length > MAX_MENUS) return { ok: false, erreur: `Une commande contient ${MAX_MENUS} menus au plus.` };

  const menus: MenuValide[] = [];
  for (let i = 0; i < c.menus.length; i++) {
    const m = c.menus[i] as Record<string, unknown> | null;
    const garniture = sousEnsemble(m?.garniture, GARNITURES);
    const viande = sousEnsemble(m?.viande, VIANDES);
    const sauce = sousEnsemble(m?.sauce, SAUCES);
    const crudites = typeof m?.crudites === "boolean" ? m.crudites : null;
    const jus = typeof m?.jus_id === "number" && Number.isInteger(m.jus_id) ? m.jus_id : null;
    if (!garniture || !viande || !sauce || crudites === null || jus === null) {
      return { ok: false, erreur: `Le menu ${i + 1} est incomplet.` };
    }
    if (!jusDisponibles.includes(jus)) {
      return { ok: false, erreur: `Le jus du menu ${i + 1} n'est plus disponible. Modifiez ce menu.` };
    }
    menus.push({ garniture, viande, sauce, crudites, jus_id: jus });
  }

  return {
    ok: true,
    client: {
      nom_client: client.nom_client.trim(),
      facebook: client.facebook.trim(),
      telephone: normaliserTelephone(client.telephone)!,
      adresse_livraison: client.adresse_livraison.trim(),
    },
    menus,
  };
}
