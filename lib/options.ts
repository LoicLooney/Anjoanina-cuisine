// Options du sandwich : définies dans le code (cahier des charges, section 3).
// Les valeurs sont celles enregistrées en base.

export const GARNITURES = ["oignons caramélisés", "salade"] as const;
export const VIANDES = ["jambon", "poulet"] as const;
export const SAUCES = ["mayonnaise", "ketchup"] as const;

export type Garniture = (typeof GARNITURES)[number];
export type Viande = (typeof VIANDES)[number];
export type Sauce = (typeof SAUCES)[number];

export const MAX_MENUS = 10;

export const STATUTS = ["nouvelle", "confirmée", "livrée", "annulée"] as const;
export type Statut = (typeof STATUTS)[number];

export type Menu = {
  garniture: Garniture[];
  viande: Viande[];
  sauce: Sauce[];
  crudites: boolean | null;
  jus_id: number | null;
};

export type MenuValide = {
  garniture: Garniture[];
  viande: Viande[];
  sauce: Sauce[];
  crudites: boolean;
  jus_id: number;
};

export type Jus = {
  id: number;
  nom: string;
  description: string | null;
  photo: string | null;
};

export function majuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** « Jambon et poulet », « Mayonnaise » … */
export function liste(valeurs: readonly string[]): string {
  if (valeurs.length === 0) return "";
  const texte =
    valeurs.length === 1
      ? valeurs[0]
      : valeurs.slice(0, -1).join(", ") + " et " + valeurs[valeurs.length - 1];
  return majuscule(texte);
}
