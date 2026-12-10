import type { Metadata } from "next";
import Link from "next/link";
import { historique, LIMITE_HISTORIQUE, type CommandeComplete } from "@/lib/commandes";
import { ariary } from "@/lib/format";
import { STATUTS, majuscule } from "@/lib/options";
import { exigerAdmin } from "@/lib/session";
import { CarteCommande, EnTeteAdmin } from "../composants";

export const metadata: Metadata = {
  title: "Historique · Anjoanina'cuisine",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Params = { du?: string; au?: string; statut?: string; q?: string };

export default async function PageHistorique({ searchParams }: { searchParams: Promise<Params> }) {
  await exigerAdmin();
  const p = await searchParams;
  const filtres: Params = {
    du: typeof p.du === "string" ? p.du : "",
    au: typeof p.au === "string" ? p.au : "",
    statut: typeof p.statut === "string" ? p.statut : "",
    q: typeof p.q === "string" ? p.q : "",
  };

  let commandes: CommandeComplete[] = [];
  let erreur = "";
  try {
    commandes = await historique(filtres);
  } catch (e) {
    console.error(e);
    erreur = "Lecture des commandes impossible. Si le projet Supabase est en pause, réactivez-le depuis son tableau de bord.";
  }
  const total = commandes.filter((c) => c.statut !== "annulée").reduce((s, c) => s + c.prix_total, 0);
  const filtre = Boolean(filtres.du || filtres.au || filtres.statut || filtres.q);

  return (
    <>
      <EnTeteAdmin actif="historique" />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="font-titre text-3xl font-semibold">Historique des commandes</h1>

        <form method="get" className="mt-5 grid gap-4 rounded-2xl border border-bordure bg-carte p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <div>
            <label htmlFor="du" className="mb-1.5 block font-semibold">Du</label>
            <input id="du" name="du" type="date" defaultValue={filtres.du} className="champ" />
          </div>
          <div>
            <label htmlFor="au" className="mb-1.5 block font-semibold">Au</label>
            <input id="au" name="au" type="date" defaultValue={filtres.au} className="champ" />
          </div>
          <div>
            <label htmlFor="statut" className="mb-1.5 block font-semibold">Statut</label>
            <select id="statut" name="statut" defaultValue={filtres.statut} className="champ">
              <option value="">Tous</option>
              {STATUTS.map((s) => (
                <option key={s} value={s}>{majuscule(s)}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="q" className="mb-1.5 block font-semibold">Nom ou téléphone</label>
            <input id="q" name="q" type="search" defaultValue={filtres.q} className="champ" placeholder="Rakoto, 034…" />
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-4">
            <button type="submit" className="bouton">Filtrer les commandes</button>
            {filtre && (
              <Link href="/admin/historique" className="bouton-second">Effacer les filtres</Link>
            )}
          </div>
        </form>

        {erreur ? (
          <p className="mt-6 rounded-xl border border-erreur/30 bg-white p-4 font-semibold text-erreur" role="alert">
            {erreur}
          </p>
        ) : (
          <p className="mt-6 text-encre-douce" role="status">
            {commandes.length} {commandes.length > 1 ? "commandes" : "commande"}
            {commandes.length > 0 && <> · {ariary(total)} hors commandes annulées</>}
            {commandes.length >= LIMITE_HISTORIQUE && <> · seules les {LIMITE_HISTORIQUE} plus récentes sont affichées, affinez les filtres</>}
          </p>
        )}

        <div className="mt-4 grid gap-4">
          {commandes.map((c) => (
            <CarteCommande key={c.id} c={c} />
          ))}
        </div>
      </main>
    </>
  );
}
