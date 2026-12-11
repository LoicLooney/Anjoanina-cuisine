"use client";

import { useId, useRef, useState } from "react";
import { JOUR_LIVRAISON } from "@/lib/calendrier";
import { ariary, pluriel } from "@/lib/format";
import {
  GARNITURES,
  MAX_MENUS,
  VIANDES,
  liste,
  majuscule,
  type Jus,
  type Menu,
  type MenuValide,
} from "@/lib/options";
import {
  formaterTelephone,
  normaliserTelephone,
  verifierClient,
  verifierMenu,
  type Client,
  type ErreursClient,
  type ErreursMenu,
} from "@/lib/validation";

const MENU_VIDE: Menu = { garniture: [], viande: [], crudites: null, jus: [] };
const CLIENT_VIDE: Client = { nom_client: "", facebook: "", telephone: "", adresse_livraison: "" };

type Confirmation = { id: number; nombre_menus: number; prix_total: number };

export default function Commande({ prix, jus }: { prix: number; jus: Jus[] }) {
  const [composition, setComposition] = useState<Menu>(MENU_VIDE);
  const [enEdition, setEnEdition] = useState<number | null>(null);
  const [menus, setMenus] = useState<MenuValide[]>([]);
  const [erreursMenu, setErreursMenu] = useState<ErreursMenu>({});
  const [annonce, setAnnonce] = useState("");
  const [client, setClient] = useState<Client>(CLIENT_VIDE);
  const [erreursClient, setErreursClient] = useState<ErreursClient>({});
  const [erreurPanier, setErreurPanier] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreurEnvoi, setErreurEnvoi] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const fenetre = useRef<HTMLDialogElement>(null);
  const idsJus = jus.map((j) => j.id);
  // [1, 2] → « Citron et mangue » (dans l'ordre du catalogue)
  const nomJus = (ids: number[]) => {
    const noms = jus.filter((j) => ids.includes(j.id)).map((j) => j.nom.toLowerCase());
    return noms.length ? liste(noms) : "Jus indisponible";
  };
  const jusIndisponible = (m: MenuValide) => m.jus.some((id) => !idsJus.includes(id));

  const plein = menus.length >= MAX_MENUS && enEdition === null;

  function basculer<K extends "garniture" | "viande">(cle: K, valeur: Menu[K][number]) {
    setComposition((c) => {
      const actuel = c[cle] as string[];
      const suivant = actuel.includes(valeur) ? actuel.filter((v) => v !== valeur) : [...actuel, valeur];
      return { ...c, [cle]: suivant };
    });
    setErreursMenu((e) => ({ ...e, [cle]: undefined }));
  }

  function ajouterMenu() {
    const erreurs = verifierMenu(composition, idsJus);
    if (Object.keys(erreurs).length > 0) {
      setErreursMenu(erreurs);
      setAnnonce("");
      const premier = document.querySelector<HTMLElement>(`[data-groupe="${Object.keys(erreurs)[0]}"]`);
      premier?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const valide: MenuValide = {
      garniture: GARNITURES.filter((g) => composition.garniture.includes(g)),
      viande: VIANDES.filter((v) => composition.viande.includes(v)),
      crudites: composition.crudites!,
      jus: idsJus.filter((id) => composition.jus.includes(id)),
    };
    if (enEdition !== null) {
      setMenus((m) => m.map((x, i) => (i === enEdition ? valide : x)));
      setAnnonce(`Menu ${enEdition + 1} modifié.`);
      setEnEdition(null);
    } else {
      if (menus.length >= MAX_MENUS) return;
      setMenus((m) => [...m, valide]);
      setAnnonce(`Menu ${menus.length + 1} ajouté à la commande.`);
    }
    setComposition(MENU_VIDE);
    setErreursMenu({});
    setErreurPanier("");
  }

  function modifierMenu(i: number) {
    setComposition({ ...menus[i] });
    setEnEdition(i);
    setErreursMenu({});
    setAnnonce("");
    document.getElementById("composer")?.scrollIntoView({ behavior: "smooth" });
  }

  function annulerModification() {
    setEnEdition(null);
    setComposition(MENU_VIDE);
    setErreursMenu({});
  }

  function supprimerMenu(i: number) {
    setMenus((m) => m.filter((_, j) => j !== i));
    if (enEdition === i) annulerModification();
    else if (enEdition !== null && enEdition > i) setEnEdition(enEdition - 1);
    setAnnonce(`Menu ${i + 1} supprimé.`);
  }

  function changerClient(cle: keyof Client, valeur: string) {
    setClient((c) => ({ ...c, [cle]: valeur }));
    if (erreursClient[cle]) setErreursClient((e) => ({ ...e, [cle]: undefined }));
  }

  function valider() {
    const erreurs = verifierClient(client);
    setErreursClient(erreurs);
    let panier = "";
    if (menus.length === 0) {
      panier = "Ajoutez au moins un menu avec le bouton « Ajouter ce menu ».";
    } else if (menus.some(jusIndisponible)) {
      panier = "Un fruit choisi n'est plus disponible : modifiez le menu concerné.";
    }
    setErreurPanier(panier);
    if (panier) {
      document.getElementById("commande")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const premier = Object.keys(erreurs)[0];
    if (premier) {
      document.getElementById(`champ-${premier}`)?.focus();
      return;
    }
    setErreurEnvoi("");
    fenetre.current?.showModal();
  }

  async function confirmer() {
    setEnvoi(true);
    setErreurEnvoi("");
    try {
      const reponse = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...client, menus }),
      });
      const donnees = await reponse.json().catch(() => ({}));
      if (!reponse.ok) {
        setErreurEnvoi(donnees.erreur || "La commande n'a pas pu être enregistrée. Réessayez.");
        return;
      }
      fenetre.current?.close();
      setConfirmation(donnees as Confirmation);
      setMenus([]);
      setClient(CLIENT_VIDE);
      setComposition(MENU_VIDE);
      setEnEdition(null);
      requestAnimationFrame(() => document.getElementById("composer")?.scrollIntoView({ behavior: "smooth" }));
    } catch {
      setErreurEnvoi("Pas de connexion. Vérifiez votre réseau puis cliquez à nouveau sur « Confirmer ».");
    } finally {
      setEnvoi(false);
    }
  }

  if (confirmation) {
    return (
      <section id="composer" className="mx-auto max-w-6xl scroll-mt-4 px-4 pb-24 sm:px-6">
        <div className="animate-entree mx-auto max-w-2xl rounded-2xl border border-bordure bg-carte p-6 text-center sm:p-10" role="status">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-caramel text-white" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className="mt-5 font-titre text-3xl font-semibold">Merci, votre commande est enregistrée</h2>
          <p className="mt-3 text-lg text-encre-douce">
            Commande n° {confirmation.id} : {pluriel(confirmation.nombre_menus, "menu")}, {ariary(confirmation.prix_total)}.
          </p>
          <p className="mt-2 text-encre-douce">
            Nous vous appelons bientôt pour confirmer. Livraison le {JOUR_LIVRAISON}.
          </p>
          <button type="button" className="bouton-second mt-7" onClick={() => setConfirmation(null)}>
            Passer une autre commande
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-12 px-4 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
      {/* 1. Composition */}
      <section id="composer" aria-labelledby="titre-composer" className="scroll-mt-4 lg:col-start-1 lg:row-start-1">
        <div className="-mx-2 rounded-2xl border border-bordure bg-carte p-4 sm:mx-0 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="titre-composer" className="font-titre text-2xl font-semibold sm:text-3xl">
              {enEdition !== null ? `Modifier le menu ${enEdition + 1}` : "Composez votre menu"}
            </h2>
            <p className="text-encre-douce">{ariary(prix)}, jus compris</p>
          </div>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-caramel-clair px-3 py-1.5 text-sm font-semibold">
            Fromage fondu inclus dans chaque sandwich
          </p>

          <div className="mt-7 grid gap-7">
            <GroupeCases
              titre="Garniture"
              aide="une ou les deux"
              nom="garniture"
              options={GARNITURES}
              coches={composition.garniture}
              erreur={erreursMenu.garniture}
              onBasculer={(v) => basculer("garniture", v)}
            />
            <GroupeCases
              titre="Viande"
              aide="une ou les deux, même prix"
              nom="viande"
              options={VIANDES}
              coches={composition.viande}
              erreur={erreursMenu.viande}
              onBasculer={(v) => basculer("viande", v)}
            />

            <fieldset data-groupe="crudites" aria-describedby={erreursMenu.crudites ? "erreur-crudites" : undefined}>
              <legend className="mb-3 font-semibold">
                Crudités <span className="font-normal text-encre-douce">· une réponse</span>
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { v: true, l: "Avec" },
                  { v: false, l: "Sans" },
                ].map(({ v, l }) => (
                  <label key={l} className="option">
                    <input
                      type="radio"
                      name="crudites"
                      checked={composition.crudites === v}
                      onChange={() => {
                        setComposition((c) => ({ ...c, crudites: v }));
                        setErreursMenu((e) => ({ ...e, crudites: undefined }));
                      }}
                    />
                    <span className="coche rounded-full" aria-hidden="true">
                      <span className="size-2 rounded-full bg-current" />
                    </span>
                    {l}
                  </label>
                ))}
              </div>
              <Erreur id="erreur-crudites" texte={erreursMenu.crudites} />
            </fieldset>

            <fieldset data-groupe="jus" aria-describedby={erreursMenu.jus ? "erreur-jus" : undefined}>
              <legend className="mb-3 font-semibold">
                Jus <span className="font-normal text-encre-douce">· 1, 2 ou 3 fruits mélangés, compris dans le menu</span>
              </legend>
              {jus.length === 0 ? (
                <p className="rounded-xl border border-bordure bg-white p-4 text-encre-douce">
                  Aucun jus n&apos;est disponible pour le moment.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
                  {jus.map((j) => (
                    <label
                      key={j.id}
                      className="option photo-zoom gap-0! overflow-hidden p-0! sm:flex-col sm:items-stretch!"
                    >
                      <input
                        type="checkbox"
                        name="jus"
                        value={j.id}
                        checked={composition.jus.includes(j.id)}
                        onChange={() => {
                          setComposition((c) => ({
                            ...c,
                            jus: c.jus.includes(j.id) ? c.jus.filter((x) => x !== j.id) : [...c.jus, j.id],
                          }));
                          setErreursMenu((e) => ({ ...e, jus: undefined }));
                        }}
                      />
                      <PhotoJus jus={j} />
                      <span className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-3">
                        <span>
                          <span className="block font-semibold">{j.nom}</span>
                          {j.description && (
                            <span className="block text-sm font-normal text-encre-douce">{j.description}</span>
                          )}
                        </span>
                        <span className="coche rounded-md" aria-hidden="true">
                          <Coche />
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {composition.jus.length > 0 && (
                <p className="mt-3 text-encre-douce">
                  Votre jus : <span className="font-semibold text-encre">{nomJus(composition.jus)}</span>
                </p>
              )}
              <Erreur id="erreur-jus" texte={erreursMenu.jus} />
            </fieldset>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" className="bouton w-full sm:w-auto" onClick={ajouterMenu} disabled={plein}>
              {enEdition !== null ? `Enregistrer le menu ${enEdition + 1}` : "Ajouter ce menu"}
            </button>
            {enEdition !== null && (
              <button type="button" className="bouton-second w-full sm:w-auto" onClick={annulerModification}>
                Annuler la modification
              </button>
            )}
          </div>
          {plein && (
            <p className="mt-3 text-encre-douce">
              {MAX_MENUS} menus au maximum par commande. Validez celle-ci, puis passez-en une autre.
            </p>
          )}
          <p className="mt-3 min-h-6 font-semibold text-ok" role="status" aria-live="polite">
            {annonce}
            {annonce && menus.length > 0 && (
              <>
                {" "}
                <a href="#commande" className="lien font-normal text-encre">
                  Voir la commande
                </a>
              </>
            )}
          </p>
        </div>
      </section>

      {/* 2. Liste des menus */}
      <section
        id="commande"
        aria-labelledby="titre-commande"
        className="scroll-mt-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="titre-commande" className="font-titre text-2xl font-semibold sm:text-3xl">
            Votre commande
          </h2>
          <p className="text-encre-douce">
            {menus.length} / {MAX_MENUS} menus
          </p>
        </div>

        {menus.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-bordure p-5 text-encre-douce">
            Aucun menu pour l&apos;instant. Composez-en un puis cliquez sur « Ajouter ce menu ».
          </p>
        ) : (
          <ol className="mt-4 grid gap-3">
            {menus.map((m, i) => (
              <li
                key={i}
                className={`rounded-2xl border bg-carte p-4 sm:p-5 ${enEdition === i ? "border-caramel" : "border-bordure"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      Menu {i + 1} <span className="font-normal text-encre-douce">· jus {nomJus(m.jus).toLowerCase()}</span>
                    </p>
                    <p className="mt-1 text-encre-douce">{resumeSandwich(m)}</p>
                    {jusIndisponible(m) && (
                      <p className="mt-1 font-semibold text-erreur">Un fruit de ce jus n&apos;est plus disponible.</p>
                    )}
                  </div>
                  <p className="shrink-0 font-semibold">{ariary(prix)}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="bouton-second min-h-11! flex-1 text-sm sm:flex-none" onClick={() => modifierMenu(i)}>
                    Modifier
                  </button>
                  <button
                    type="button"
                    className="bouton-second min-h-11! flex-1 text-sm hover:border-erreur! sm:flex-none"
                    onClick={() => supprimerMenu(i)}
                    aria-label={`Supprimer le menu ${i + 1}`}
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-encre px-5 py-4 text-carte">
          <span>Total · {pluriel(menus.length, "menu")}</span>
          <span className="font-titre text-2xl font-semibold" aria-live="polite">
            {ariary(menus.length * prix)}
          </span>
        </div>
        <Erreur id="erreur-panier" texte={erreurPanier} />
      </section>

      {/* 3. Coordonnées */}
      <section id="coordonnees" aria-labelledby="titre-coordonnees" className="scroll-mt-4 lg:col-start-1 lg:row-start-2">
        <h2 id="titre-coordonnees" className="font-titre text-2xl font-semibold sm:text-3xl">
          Vos coordonnées
        </h2>
        <p className="mt-2 text-encre-douce">Pour vous appeler et vous livrer. Paiement à la livraison ou par mobile money.</p>

        <form
          className="mt-6 grid gap-5 rounded-2xl border border-bordure bg-carte p-5 sm:grid-cols-2 sm:p-8"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            valider();
          }}
        >
          <Champ
            nom="nom_client"
            label="Nom"
            autoComplete="name"
            valeur={client.nom_client}
            erreur={erreursClient.nom_client}
            onChange={changerClient}
          />
          <Champ
            nom="facebook"
            label="Nom Facebook"
            facultatif
            valeur={client.facebook}
            erreur={erreursClient.facebook}
            onChange={changerClient}
          />
          <Champ
            nom="telephone"
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            aide="032, 033, 034, 037 ou 038"
            valeur={client.telephone}
            erreur={erreursClient.telephone}
            onChange={changerClient}
          />
          <Champ
            nom="adresse_livraison"
            label="Adresse de livraison"
            autoComplete="street-address"
            aide="Quartier, rue, repère"
            valeur={client.adresse_livraison}
            erreur={erreursClient.adresse_livraison}
            onChange={changerClient}
          />
          <div className="sm:col-span-2">
            <button type="submit" className="bouton w-full">
              Valider · {ariary(menus.length * prix)}
            </button>
          </div>
        </form>
      </section>

      {/* Barre du total sur mobile */}
      {menus.length > 0 && (
        <div className="bas-sur fixed inset-x-0 bottom-0 z-30 border-t border-bordure bg-carte/95 px-4 pt-3 shadow-[0_-6px_20px_-12px_rgb(62_44_30/0.4)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <a href="#commande" className="flex min-h-12 flex-1 flex-col justify-center leading-tight">
              <span className="text-sm text-encre-douce">
                {pluriel(menus.length, "menu")} · voir
              </span>
              <span className="font-titre text-xl font-semibold">{ariary(menus.length * prix)}</span>
            </a>
            <button type="button" className="bouton px-6!" onClick={valider}>
              Valider
            </button>
          </div>
        </div>
      )}

      {/* 4. Récapitulatif */}
      <dialog
        ref={fenetre}
        aria-labelledby="titre-recap"
        className="panneau m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-carte p-0 text-encre shadow-2xl backdrop:bg-encre/55 sm:open:animate-fenetre"
        onCancel={(e) => envoi && e.preventDefault()}
      >
        <div className="px-5 pt-3 sm:p-7 sm:pb-0">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-bordure sm:hidden" aria-hidden="true" />
          <h2 id="titre-recap" className="font-titre text-2xl font-semibold">
            Récapitulatif
          </h2>
          <ol className="mt-4 grid gap-3">
            {menus.map((m, i) => (
              <li key={i} className="border-b border-bordure pb-3">
                <p className="flex justify-between gap-3 font-semibold">
                  <span>
                    Menu {i + 1} · jus {nomJus(m.jus).toLowerCase()}
                  </span>
                  <span className="shrink-0">{ariary(prix)}</span>
                </p>
                <p className="mt-0.5 text-sm text-encre-douce">{resumeSandwich(m)}</p>
              </li>
            ))}
          </ol>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-encre-douce">Nom</dt>
            <dd>{client.nom_client.trim()}</dd>
            {client.facebook.trim() && (
              <>
                <dt className="text-encre-douce">Facebook</dt>
                <dd className="break-words">{client.facebook.trim()}</dd>
              </>
            )}
            <dt className="text-encre-douce">Téléphone</dt>
            <dd>{formaterTelephone(normaliserTelephone(client.telephone) ?? client.telephone)}</dd>
            <dt className="text-encre-douce">Livraison</dt>
            <dd className="break-words">{client.adresse_livraison.trim()}</dd>
          </dl>
          <p className="mt-5 flex items-baseline justify-between rounded-xl bg-caramel-clair px-4 py-3 font-semibold">
            <span>Total · {pluriel(menus.length, "menu")}</span>
            <span className="font-titre text-2xl">{ariary(menus.length * prix)}</span>
          </p>
          {erreurEnvoi && (
            <p className="mt-4 rounded-xl border border-erreur/30 bg-white p-3 font-semibold text-erreur" role="alert">
              {erreurEnvoi}
            </p>
          )}
        </div>
        <div className="bas-sur sticky bottom-0 mt-4 grid grid-cols-2 gap-3 border-t border-bordure bg-carte px-5 pt-3 sm:px-7 sm:pb-7">
          <button type="button" className="bouton-second" onClick={() => fenetre.current?.close()} disabled={envoi}>
            Modifier
          </button>
          <button type="button" className="bouton" onClick={confirmer} disabled={envoi}>
            {envoi ? "Envoi…" : "Confirmer"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

function resumeSandwich(m: MenuValide): string {
  return [
    liste(m.viande),
    liste(m.garniture),
    m.crudites ? "Avec crudités" : "Sans crudités",
  ].join(" · ");
}

function GroupeCases<T extends string>({
  titre,
  aide,
  nom,
  options,
  coches,
  erreur,
  onBasculer,
}: {
  titre: string;
  aide: string;
  nom: string;
  options: readonly T[];
  coches: T[];
  erreur?: string;
  onBasculer: (v: T) => void;
}) {
  return (
    <fieldset data-groupe={nom} aria-describedby={erreur ? `erreur-${nom}` : undefined}>
      <legend className="mb-3 font-semibold">
        {titre} <span className="font-normal text-encre-douce">· {aide}</span>
      </legend>
      <div className="grid grid-cols-2 gap-3">
        {options.map((o) => (
          <label key={o} className="option">
            <input type="checkbox" name={nom} value={o} checked={coches.includes(o)} onChange={() => onBasculer(o)} />
            <span className="coche rounded-md" aria-hidden="true">
              <Coche />
            </span>
            {majuscule(o)}
          </label>
        ))}
      </div>
      <Erreur id={`erreur-${nom}`} texte={erreur} />
    </fieldset>
  );
}

function Coche() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Erreur({ id, texte }: { id: string; texte?: string }) {
  if (!texte) return null;
  return (
    <p id={id} className="mt-2 font-semibold text-erreur" role="alert">
      {texte}
    </p>
  );
}

// Couleur du fruit quand le jus n'a pas encore de photo
const TEINTES_JUS: Record<string, string> = {
  citron: "#f3e27a",
  mangue: "#f6b24c",
  ananas: "#f2cf5b",
};
const TEINTES = ["#e9b9a6", "#f0c987", "#e7d08f", "#c9d6a3", "#f2b48f", "#e6a9b4"];

function PhotoJus({ jus }: { jus: Jus }) {
  // Téléphone : vignette carrée à gauche ; écran large : photo en haut de la carte
  if (jus.photo) {
    return (
      <span className="block size-20 flex-none self-stretch overflow-hidden bg-bordure sm:aspect-[4/3] sm:size-auto">

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={jus.photo} alt={`Jus ${jus.nom}`} loading="lazy" decoding="async" className="size-full object-cover" />
      </span>
    );
  }
  const teinte =
    TEINTES_JUS[jus.nom.toLowerCase()] ??
    TEINTES[[...jus.nom].reduce((s, c) => s + c.charCodeAt(0), 0) % TEINTES.length];
  return (
    <span
      className="grid size-20 flex-none place-items-center self-stretch sm:aspect-[4/3] sm:size-auto"
      style={{ background: teinte }}
      aria-hidden="true"
    >
      <span className="font-titre text-3xl font-semibold text-encre/80 sm:text-5xl">{jus.nom.charAt(0)}</span>
    </span>
  );
}

function Champ({
  nom,
  label,
  valeur,
  erreur,
  onChange,
  facultatif,
  aide,
  type = "text",
  autoComplete,
  inputMode,
}: {
  nom: keyof Client;
  label: string;
  valeur: string;
  erreur?: string;
  onChange: (cle: keyof Client, valeur: string) => void;
  facultatif?: boolean;
  aide?: string;
  type?: string;
  autoComplete?: string;
  inputMode?: "tel" | "text";
}) {
  const idAide = useId();
  const decrit = [aide ? idAide : null, erreur ? `erreur-champ-${nom}` : null].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={`champ-${nom}`} className="mb-1.5 block font-semibold">
        {label} {facultatif && <span className="font-normal text-encre-douce">(facultatif)</span>}
      </label>
      <input
        id={`champ-${nom}`}
        name={nom}
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        className="champ"
        value={valeur}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={decrit || undefined}
        aria-required={facultatif ? undefined : true}
        onChange={(e) => onChange(nom, e.target.value)}
      />
      {aide && (
        <p id={idAide} className="mt-1 text-sm text-encre-douce">
          {aide}
        </p>
      )}
      <Erreur id={`erreur-champ-${nom}`} texte={erreur} />
    </div>
  );
}
