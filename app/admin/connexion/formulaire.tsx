"use client";

import { useActionState } from "react";
import { connexion, type EtatConnexion } from "../actions";

export default function FormulaireConnexion() {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(connexion, {});
  return (
    <form action={action} className="mt-6 grid gap-5">
      <div>
        <label htmlFor="utilisateur" className="mb-1.5 block font-semibold">
          Identifiant
        </label>
        <input
          id="utilisateur"
          name="utilisateur"
          autoComplete="username"
          required
          className="champ"
          aria-invalid={etat.erreur ? true : undefined}
          aria-describedby={etat.erreur ? "erreur-connexion" : undefined}
        />
      </div>
      <div>
        <label htmlFor="mot_de_passe" className="mb-1.5 block font-semibold">
          Mot de passe
        </label>
        <input
          id="mot_de_passe"
          name="mot_de_passe"
          type="password"
          autoComplete="current-password"
          required
          className="champ"
          aria-invalid={etat.erreur ? true : undefined}
          aria-describedby={etat.erreur ? "erreur-connexion" : undefined}
        />
        {etat.erreur && (
          <p id="erreur-connexion" className="mt-2 font-semibold text-erreur" role="alert">
            {etat.erreur}
          </p>
        )}
      </div>
      <button type="submit" className="bouton w-full" disabled={enCours}>
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
