"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changerStatut } from "@/lib/commandes";
import { STATUTS, type Statut } from "@/lib/options";
import {
  adresseIp,
  exigerAdmin,
  fermerSession,
  identifiantsValides,
  ouvrirSession,
} from "@/lib/session";
import { effacer, minutesDeBlocage, noterEchec } from "@/lib/tentatives";

export type EtatConnexion = { erreur?: string };

export async function connexion(_etat: EtatConnexion, form: FormData): Promise<EtatConnexion> {
  const utilisateur = String(form.get("utilisateur") ?? "").trim();
  const motDePasse = String(form.get("mot_de_passe") ?? "");
  const cle = "ip:" + (await adresseIp());

  try {
    const minutes = await minutesDeBlocage(cle);
    if (minutes > 0) {
      return { erreur: `Trop d'essais ratés. Réessayez dans ${minutes} min.` };
    }
    if (!utilisateur || !motDePasse || !identifiantsValides(utilisateur, motDePasse)) {
      const bloque = await noterEchec(cle);
      return {
        erreur: bloque
          ? "Trop d'essais ratés. La connexion est bloquée pendant 15 minutes."
          : "Identifiant ou mot de passe incorrect.",
      };
    }
    await effacer(cle);
  } catch (e) {
    console.error(e);
    return { erreur: "Connexion impossible pour le moment. Vérifiez la configuration du serveur." };
  }

  await ouvrirSession(utilisateur);
  redirect("/admin");
}

export async function deconnexion() {
  await fermerSession();
  redirect("/admin/connexion");
}

export async function modifierStatut(form: FormData) {
  await exigerAdmin();
  const id = Number(form.get("id"));
  const statut = String(form.get("statut")) as Statut;
  if (!Number.isInteger(id) || id <= 0 || !STATUTS.includes(statut)) return;
  await changerStatut(id, statut);
  revalidatePath("/admin");
  revalidatePath("/admin/historique");
}
