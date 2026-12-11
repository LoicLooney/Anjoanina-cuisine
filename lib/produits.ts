import "server-only";
import { supabase } from "./supabase";
import type { Jus } from "./options";

export type Catalogue = {
  prix: number;
  photoMenu: string | null;
  jus: Jus[];
};

/** Prix du menu et jus disponibles, lus dans la base. */
export async function lireCatalogue(): Promise<Catalogue> {
  // En local, sans base configurée : catalogue d'essai pour voir la page.
  // (ou avec CATALOGUE_ESSAI=1 pour tester la page sans toucher à la base)
  if (process.env.NODE_ENV === "development" && (!process.env.SUPABASE_URL || process.env.CATALOGUE_ESSAI === "1")) {
    return {
      prix: 20000,
      photoMenu: "/images/menu.webp",
      jus: [
        { id: 1, nom: "Citron", description: "Frais et acidulé", photo: null },
        { id: 2, nom: "Mangue", description: "Mûre et onctueuse", photo: null },
        { id: 3, nom: "Ananas", description: "Doux et parfumé", photo: null },
      ],
    };
  }

  const { data, error } = await supabase()
    .from("produits")
    .select("id, nom, categorie, description, prix, photo, disponible")
    .order("id");
  if (error) throw new Error("Lecture des produits impossible : " + error.message);

  const menu = data.find((p) => p.categorie === "menu");
  if (!menu || typeof menu.prix !== "number") {
    throw new Error("La ligne « Menu » (avec son prix) manque dans la table produits.");
  }
  return {
    prix: menu.prix,
    photoMenu: menu.photo,
    jus: data
      .filter((p) => p.categorie === "jus" && p.disponible)
      .map((p) => ({ id: p.id, nom: p.nom, description: p.description, photo: p.photo })),
  };
}
