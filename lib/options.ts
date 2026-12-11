// Options du sandwich : définies dans le code (cahier des charges, section 3).
// Les valeurs sont celles enregistrées en base.

export const GARNITURES = ["oignons caramélisés", "salade"] as const;
export const VIANDES = ["jambon", "poulet"] as const;

export type Garniture = (typeof GARNITURES)[number];
export type Viande = (typeof VIANDES)[number];

export const MAX_MENUS = 10;

export const STATUTS = ["nouvelle", "confirmée", "livrée", "annulée"] as const;
export type Statut = (typeof STATUTS)[number];

// Le jus est un mélange de 1 à 3 fruits (identifiants de la table produits)
export type Menu = {
  garniture: Garniture[];
  viande: Viande[];
  crudites: boolean | null;
  jus: number[];
};

export type MenuValide = {
  garniture: Garniture[];
  viande: Viande[];
  crudites: boolean;
  jus: number[];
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
