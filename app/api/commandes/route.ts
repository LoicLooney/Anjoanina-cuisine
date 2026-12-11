import { NextResponse } from "next/server";
import { commandesOuvertes, JOUR_FIN_COMMANDES } from "@/lib/calendrier";
import { lireCatalogue } from "@/lib/produits";
import { supabase } from "@/lib/supabase";
import { lireCommande } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(requete: Request) {
  if (!commandesOuvertes()) {
    return NextResponse.json(
      { erreur: `Les commandes sont closes depuis le ${JOUR_FIN_COMMANDES}.` },
      { status: 403 },
    );
  }
  let corps: unknown;
  try {
    corps = await requete.json();
  } catch {
    return NextResponse.json({ erreur: "Commande illisible." }, { status: 400 });
  }

  let catalogue;
  try {
    catalogue = await lireCatalogue();
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { erreur: "Le service est momentanément indisponible. Réessayez dans un instant." },
      { status: 503 },
    );
  }

  // Revérification complète côté serveur
  const resultat = lireCommande(
    corps,
    catalogue.jus.map((j) => j.id),
  );
  if (!resultat.ok) return NextResponse.json({ erreur: resultat.erreur }, { status: 422 });

  const { client, menus } = resultat;
  let data: unknown = null;
  let error: { message?: string } | null = null;
  try {
    ({ data, error } = await supabase().rpc("creer_commande", {
      p_nom_client: client.nom_client,
      p_facebook: client.facebook || null,
      p_telephone: client.telephone,
      p_adresse_livraison: client.adresse_livraison,
      p_lignes: menus,
    }));
  } catch (e) {
    error = { message: e instanceof Error ? e.message : String(e) };
  }

  if (error) {
    console.error("creer_commande", error);
    const jus = error.message?.includes("Jus indisponible");
    return NextResponse.json(
      {
        erreur: jus
          ? "Un des fruits choisis n'est plus disponible. Modifiez le menu concerné."
          : "La commande n'a pas pu être enregistrée. Réessayez dans un instant.",
      },
      { status: jus ? 422 : 500 },
    );
  }

  // Total recalculé à partir du prix en base, jamais celui du navigateur
  return NextResponse.json({
    id: data as number,
    nombre_menus: menus.length,
    prix_total: menus.length * catalogue.prix,
  });
}
