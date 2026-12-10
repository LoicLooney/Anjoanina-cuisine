/** 20000 → « 20 000 Ar » (espaces insécables) */
export function ariary(montant: number): string {
  const chiffres = Math.round(montant)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${chiffres} Ar`;
}

export const FUSEAU = "Indian/Antananarivo";

export function dateHeure(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: FUSEAU,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function pluriel(n: number, singulier: string, plurielForme = singulier + "s"): string {
  return `${n} ${n > 1 ? plurielForme : singulier}`;
}
