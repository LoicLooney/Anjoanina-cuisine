import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "anj_admin";
export const DUREE_SESSION_S = 8 * 60 * 60; // 8 heures

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET doit contenir au moins 32 caractères.");
  return s;
}

function signer(donnees: string): string {
  return createHmac("sha256", secret()).update(donnees).digest("base64url");
}

function egal(a: string, b: string): boolean {
  // Comparaison à temps constant, quelle que soit la longueur
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function identifiantsValides(utilisateur: string, motDePasse: string): boolean {
  const u = process.env.ADMIN_USERNAME;
  const p = process.env.ADMIN_PASSWORD;
  if (!u || !p) throw new Error("ADMIN_USERNAME et ADMIN_PASSWORD doivent être définies.");
  const okU = egal(utilisateur, u);
  const okP = egal(motDePasse, p);
  return okU && okP;
}

export function creerJeton(utilisateur: string): string {
  const charge = Buffer.from(
    JSON.stringify({ u: utilisateur, exp: Math.floor(Date.now() / 1000) + DUREE_SESSION_S }),
  ).toString("base64url");
  return `${charge}.${signer(charge)}`;
}

export function jetonValide(jeton: string | undefined): boolean {
  if (!jeton) return false;
  const [charge, signature] = jeton.split(".");
  if (!charge || !signature || !egal(signature, signer(charge))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(charge, "base64url").toString()) as { exp: number };
    return typeof exp === "number" && exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

export async function ouvrirSession(utilisateur: string) {
  (await cookies()).set(COOKIE, creerJeton(utilisateur), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_SESSION_S,
  });
}

export async function fermerSession() {
  (await cookies()).delete(COOKIE);
}

export async function estConnecte(): Promise<boolean> {
  return jetonValide((await cookies()).get(COOKIE)?.value);
}

/** Pour les pages et actions admin : renvoie vers la connexion sans session valide. */
export async function exigerAdmin() {
  if (!(await estConnecte())) redirect("/admin/connexion");
}

export async function adresseIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "inconnue"
  );
}
