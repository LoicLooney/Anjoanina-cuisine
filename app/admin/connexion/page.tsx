import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { estConnecte } from "@/lib/session";
import FormulaireConnexion from "./formulaire";

export const metadata: Metadata = {
  title: "Connexion · Anjoanina'cuisine",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PageConnexion() {
  if (await estConnecte()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-titre text-xl font-semibold">
          Anjoanina&apos;cuisine
        </Link>
        <div className="mt-5 rounded-2xl border border-bordure bg-carte p-6 sm:p-8">
          <h1 className="font-titre text-2xl font-semibold">Espace administrateur</h1>
          <FormulaireConnexion />
        </div>
      </div>
    </main>
  );
}
