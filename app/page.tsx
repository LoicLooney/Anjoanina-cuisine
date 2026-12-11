import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { commandesOuvertes, JOUR_FIN_COMMANDES, JOUR_LIVRAISON } from "@/lib/calendrier";
import { ariary } from "@/lib/format";
import { majuscule } from "@/lib/options";
import { lireCatalogue, type Catalogue } from "@/lib/produits";
import Commande from "./commande";
import photoMenu from "@/public/images/menu.webp";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  let image = "/images/menu-partage.jpg";
  let prix = 20000;
  try {
    const c = await lireCatalogue();
    prix = c.prix;
    if (c.photoMenu?.startsWith("http")) image = c.photoMenu;
  } catch {
    // Base indisponible : valeurs par défaut
  }
  const description = `Sandwich composé et jus maison : ${ariary(prix)} le menu. Livraison le ${JOUR_LIVRAISON}, commandes jusqu'au ${JOUR_FIN_COMMANDES}.`;
  return {
    title: "Anjoanina'cuisine · Sandwich et jus maison",
    description,
    openGraph: {
      title: "Anjoanina'cuisine",
      description,
      type: "website",
      locale: "fr_FR",
      siteName: "Anjoanina'cuisine",
      images: [{ url: image, width: 1200, height: 630, alt: "Sandwich composé et jus maison" }],
    },
    twitter: { card: "summary_large_image", title: "Anjoanina'cuisine", description, images: [image] },
  };
}

export default async function Accueil() {
  let catalogue: Catalogue | null = null;
  try {
    catalogue = await lireCatalogue();
  } catch (e) {
    console.error(e);
  }
  const ouvert = commandesOuvertes();

  return (
    <>
      <a
        href="#composer"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-carte focus:px-4 focus:py-3"
      >
        Aller à la commande
      </a>

      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="font-titre text-xl font-semibold tracking-tight sm:text-2xl">
          Anjoanina&apos;cuisine
        </Link>
        <a href="#composer" className="bouton-second min-h-11! px-4! text-sm">
          Commander
        </a>
      </header>

      <main>
        {/* Premier écran : la photo, ce qui est vendu, le prix */}
        <section className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-10 pt-2 sm:px-6 md:grid-cols-[1fr_1.25fr] md:gap-12 md:pb-16 md:pt-6">
          <div className="photo-zoom relative aspect-[3/2] overflow-hidden rounded-2xl bg-white animate-entree md:order-2">
            <Image
              src={photoMenu}
              alt="Sandwich baguette au poulet, jambon, fromage fondu et oignons caramélisés, avec des jus de mangue et d'ananas"
              fill
              priority
              placeholder="blur"
              sizes="(min-width: 768px) 46vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="animate-entree [animation-delay:120ms] md:order-1">
            <h1 className="font-titre text-[2.35rem] leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Votre sandwich composé et un jus maison, livrés.
            </h1>
            <p className="mt-5 max-w-md text-lg text-encre-douce">
              Choisissez la garniture, la viande et les fruits de votre jus. Le fromage fondu est déjà dedans.
            </p>
            <p className="mt-6 flex items-baseline gap-3">
              <span className="font-titre text-4xl font-semibold">{ariary(catalogue?.prix ?? 20000)}</span>
              <span className="text-encre-douce">le menu, jus compris</span>
            </p>
            <dl className="mt-5 grid max-w-md grid-cols-2 overflow-hidden rounded-xl border border-bordure bg-carte">
              <div className="px-4 py-3">
                <dt className="text-sm text-encre-douce">Livraison</dt>
                <dd className="font-semibold">{majuscule(JOUR_LIVRAISON)}</dd>
              </div>
              <div className="border-l border-bordure px-4 py-3">
                <dt className="text-sm text-encre-douce">Commandes jusqu&apos;au</dt>
                <dd className="font-semibold">{majuscule(JOUR_FIN_COMMANDES)}</dd>
              </div>
            </dl>
            {ouvert && (
              <a href="#composer" className="bouton mt-6 w-full sm:w-auto">
                Composer mon menu
              </a>
            )}
          </div>
        </section>

        {!ouvert ? (
          <section id="composer" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
            <div className="rounded-2xl border border-bordure bg-carte p-6 sm:p-8">
              <h2 className="font-titre text-2xl font-semibold">Commandes closes</h2>
              <p className="mt-3 text-encre-douce">
                Les commandes se sont arrêtées le {JOUR_FIN_COMMANDES}. Merci à tous, livraison le {JOUR_LIVRAISON}.
              </p>
            </div>
          </section>
        ) : catalogue ? (
          <Commande prix={catalogue.prix} jus={catalogue.jus} />
        ) : (
          <section id="composer" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
            <div className="rounded-2xl border border-bordure bg-carte p-6 sm:p-8">
              <h2 className="font-titre text-2xl font-semibold">Commandes momentanément indisponibles</h2>
              <p className="mt-3 text-encre-douce">
                Le service de commande ne répond pas pour l&apos;instant. Revenez dans quelques minutes.
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-bordure">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pb-28 pt-6 text-sm lg:pb-6 text-encre-douce sm:px-6">
          <p>Paiement à la livraison ou par mobile money.</p>
          <p>
            <Link href="/admin" className="inline-block px-1 py-1 text-encre-douce/70 hover:text-encre" aria-label="Espace administrateur">
              ©
            </Link>{" "}
            {new Date().getFullYear()} Anjoanina&apos;cuisine
          </p>
        </div>
      </footer>
    </>
  );
}
