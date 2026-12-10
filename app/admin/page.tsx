import type { Metadata } from "next";
import { commandesATraiter, type CommandeComplete } from "@/lib/commandes";
import { exigerAdmin } from "@/lib/session";
import { CarteCommande, EnTeteAdmin } from "./composants";

export const metadata: Metadata = {
  title: "Commandes à traiter · Anjoanina'cuisine",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PageATraiter() {
  await exigerAdmin();

  let commandes: CommandeComplete[] = [];
  let erreur = "";
  try {
    commandes = await commandesATraiter();
  } catch (e) {
    console.error(e);
    erreur = "Lecture des commandes impossible. Si le projet Supabase est en pause, réactivez-le depuis son tableau de bord.";
  }

  return (
    <>
      <EnTeteAdmin actif="traiter" />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="font-titre text-3xl font-semibold">
          {commandes.length} {commandes.length > 1 ? "commandes" : "commande"} à traiter
        </h1>
        <p className="mt-1 text-encre-douce">Statut nouvelle ou confirmée, les plus récentes en haut.</p>

        {erreur && (
          <p className="mt-6 rounded-xl border border-erreur/30 bg-white p-4 font-semibold text-erreur" role="alert">
            {erreur}
          </p>
        )}
        {!erreur && commandes.length === 0 && (
          <p className="mt-6 rounded-2xl border border-dashed border-bordure p-6 text-encre-douce">
            Rien à traiter pour l&apos;instant.
          </p>
        )}
        <div className="mt-6 grid gap-4">
          {commandes.map((c) => (
            <CarteCommande key={c.id} c={c} />
          ))}
        </div>
      </main>
    </>
  );
}
