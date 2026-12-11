import Link from "next/link";
import type { CommandeComplete } from "@/lib/commandes";
import { ariary, dateHeure, pluriel } from "@/lib/format";
import { STATUTS, liste, majuscule, type Statut } from "@/lib/options";
import { formaterTelephone } from "@/lib/validation";
import { deconnexion, modifierStatut } from "./actions";

const COULEUR_STATUT: Record<Statut, string> = {
  nouvelle: "bg-caramel text-white",
  confirmée: "bg-[#2f5f8a] text-white",
  livrée: "bg-ok text-white",
  annulée: "bg-[#6b6159] text-white",
};

export function EnTeteAdmin({ actif }: { actif: "traiter" | "historique" }) {
  const onglet = (cle: typeof actif, href: string, texte: string) => (
    <Link
      href={href}
      aria-current={actif === cle ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-lg px-3 font-semibold transition-colors ${
        actif === cle ? "bg-encre text-carte" : "hover:bg-bordure/60"
      }`}
    >
      {texte}
    </Link>
  );
  return (
    <header className="border-b border-bordure bg-carte">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="font-titre text-lg font-semibold">
          Anjoanina&apos;cuisine
        </Link>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Administration">
          {onglet("traiter", "/admin", "À traiter")}
          {onglet("historique", "/admin/historique", "Historique")}
          <form action={deconnexion}>
            <button type="submit" className="inline-flex min-h-11 items-center rounded-lg px-3 text-encre-douce hover:bg-bordure/60 hover:text-encre">
              Déconnexion
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}

export function CarteCommande({ c }: { c: CommandeComplete }) {
  return (
    <article className="rounded-2xl border border-bordure bg-carte p-4 sm:p-6" aria-labelledby={`cmd-${c.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`cmd-${c.id}`} className="font-titre text-xl font-semibold">
            N° {c.id} · {c.nom_client}
          </h2>
          <p className="text-sm text-encre-douce">{dateHeure(c.date_commande)}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${COULEUR_STATUT[c.statut]}`}>
          {majuscule(c.statut)}
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-1.5">
          <dt className="text-encre-douce">Téléphone</dt>
          <dd>
            <a href={`tel:${c.telephone}`} className="lien font-semibold">
              {formaterTelephone(c.telephone)}
            </a>
          </dd>
          {c.facebook && (
            <>
              <dt className="text-encre-douce">Facebook</dt>
              <dd className="break-words">
                {/^https?:\/\//.test(c.facebook) ? (
                  <a href={c.facebook} className="lien" target="_blank" rel="noopener noreferrer nofollow">
                    {c.facebook}
                  </a>
                ) : (
                  c.facebook
                )}
              </dd>
            </>
          )}
          <dt className="text-encre-douce">Livraison</dt>
          <dd className="break-words">{c.adresse_livraison}</dd>
          <dt className="text-encre-douce">Total</dt>
          <dd className="font-semibold">
            {ariary(c.prix_total)} · {pluriel(c.nombre_menus, "menu")}
          </dd>
        </dl>

        <ol className="grid content-start gap-2">
          {c.lignes_commande.map((l, i) => (
            <li key={l.id} className="rounded-xl border border-bordure bg-white px-3 py-2">
              <p className="font-semibold">
                Menu {i + 1} · jus{" "}
                {l.jus?.length ? liste(l.jus.map((n) => n.toLowerCase())).toLowerCase() : (l.ancien_jus?.nom ?? "?")}
              </p>
              <p className="text-sm text-encre-douce">
                {liste(l.viande)} · {liste(l.garniture)} ·{" "}
                {l.sauce?.length ? <>{liste(l.sauce)} · </> : null}
                {l.crudites ? "avec crudités" : "sans crudités"}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <form action={modifierStatut} className="mt-4 flex flex-wrap gap-2">
        <input type="hidden" name="id" value={c.id} />
        <span className="sr-only">Changer le statut :</span>
        {STATUTS.map((s) => (
          <button
            key={s}
            type="submit"
            name="statut"
            value={s}
            aria-pressed={c.statut === s}
            className={`min-h-11 flex-1 rounded-lg border-2 px-3 text-sm font-semibold transition sm:flex-none ${
              c.statut === s
                ? "border-caramel bg-caramel-clair"
                : "border-bordure bg-white hover:-translate-y-px hover:border-caramel"
            }`}
          >
            {majuscule(s)}
          </button>
        ))}
      </form>
    </article>
  );
}
