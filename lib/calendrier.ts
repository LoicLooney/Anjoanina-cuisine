// Dates de la vente (heure de Madagascar, UTC+3).
// Pour une nouvelle vente, changez ces deux lignes puis renvoyez le code sur GitHub.

/** Dernier instant où une commande est acceptée : fin de journée du 22 décembre. */
export const FIN_COMMANDES = new Date("2026-12-22T23:59:59+03:00");

/** Jour de livraison, tel qu'affiché sur le site. */
export const JOUR_LIVRAISON = "jeudi 24 décembre";
export const JOUR_FIN_COMMANDES = "mardi 22 décembre";

export function commandesOuvertes(maintenant = new Date()): boolean {
  return maintenant.getTime() <= FIN_COMMANDES.getTime();
}
