import "server-only";
import { supabase } from "./supabase";
import { STATUTS, type Statut } from "./options";
import { normaliserTelephone } from "./validation";

export type LigneCommande = {
  id: number;
  garniture: string[];
  viande: string[];
  /** Vide depuis le retrait du choix de sauce ; rempli sur les premières commandes */
  sauce: string[] | null;
  crudites: boolean;
  prix_unitaire: number;
  /** Fruits du jus (nouveau format) */
  jus: string[] | null;
  /** Jus unique (premières commandes) */
  ancien_jus: { nom: string } | null;
};

export type CommandeComplete = {
  id: number;
  date_commande: string;
  nom_client: string;
  facebook: string | null;
  telephone: string;
  adresse_livraison: string;
  nombre_menus: number;
  prix_total: number;
  statut: Statut;
  lignes_commande: LigneCommande[];
};

const CHAMPS =
  "id, date_commande, nom_client, facebook, telephone, adresse_livraison, nombre_menus, prix_total, statut, " +
  "lignes_commande(id, garniture, viande, sauce, crudites, prix_unitaire, jus, ancien_jus:produits(nom))";

function trier(c: CommandeComplete[]): CommandeComplete[] {
  for (const x of c) x.lignes_commande.sort((a, b) => a.id - b.id);
  return c;
}

/** Commandes « nouvelle » ou « confirmée », quelle que soit leur date. */
export async function commandesATraiter(): Promise<CommandeComplete[]> {
  const { data, error } = await supabase()
    .from("commandes")
    .select(CHAMPS)
    .in("statut", ["nouvelle", "confirmée"])
    .order("date_commande", { ascending: false });
  if (error) throw new Error(error.message);
  return trier(data as unknown as CommandeComplete[]);
}

export type Filtres = { du?: string; au?: string; statut?: string; q?: string };

const JOUR = /^\d{4}-\d{2}-\d{2}$/;
export const LIMITE_HISTORIQUE = 300;

export async function historique(f: Filtres): Promise<CommandeComplete[]> {
  let requete = supabase().from("commandes").select(CHAMPS).order("date_commande", { ascending: false });

  // Dates saisies à l'heure de Madagascar (UTC+3)
  if (f.du && JOUR.test(f.du)) requete = requete.gte("date_commande", `${f.du}T00:00:00+03:00`);
  if (f.au && JOUR.test(f.au)) {
    const fin = new Date(`${f.au}T00:00:00+03:00`);
    fin.setUTCDate(fin.getUTCDate() + 1);
    requete = requete.lt("date_commande", fin.toISOString());
  }
  if (f.statut && (STATUTS as readonly string[]).includes(f.statut)) requete = requete.eq("statut", f.statut);

  if (f.q) {
    // Retire les caractères qui ont un sens dans les filtres PostgREST
    const texte = f.q.replace(/[,()*%\\:"'.]/g, " ").trim().slice(0, 80);
    const chiffres = (normaliserTelephone(f.q) ?? f.q.replace(/\D/g, "")).slice(0, 10);
    const conditions: string[] = [];
    if (texte) conditions.push(`nom_client.ilike.*${texte}*`);
    if (chiffres.length >= 3) conditions.push(`telephone.like.*${chiffres}*`);
    if (conditions.length) requete = requete.or(conditions.join(","));
  }

  const { data, error } = await requete.limit(LIMITE_HISTORIQUE);
  if (error) throw new Error(error.message);
  return trier(data as unknown as CommandeComplete[]);
}

export async function changerStatut(id: number, statut: Statut) {
  const { error } = await supabase().from("commandes").update({ statut }).eq("id", id);
  if (error) throw new Error(error.message);
}
