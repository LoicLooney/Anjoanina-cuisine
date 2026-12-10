import "server-only";
import { supabase } from "./supabase";

const MAX_ECHECS = 5;
const BLOCAGE_MS = 15 * 60 * 1000;

type Ligne = { cle: string; echecs: number; derniere_tentative: string; bloque_jusqua: string | null };

async function lire(cle: string): Promise<Ligne | null> {
  const { data, error } = await supabase().from("tentatives_connexion").select("*").eq("cle", cle).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Ligne | null;
}

/** Minutes restantes de blocage, ou 0 si la connexion est permise. */
export async function minutesDeBlocage(cle: string): Promise<number> {
  const l = await lire(cle);
  if (!l?.bloque_jusqua) return 0;
  const reste = new Date(l.bloque_jusqua).getTime() - Date.now();
  return reste > 0 ? Math.ceil(reste / 60000) : 0;
}

/** Note un échec ; renvoie true si ce dernier déclenche le blocage. */
export async function noterEchec(cle: string): Promise<boolean> {
  const l = await lire(cle);
  const maintenant = Date.now();
  const recent = l && maintenant - new Date(l.derniere_tentative).getTime() < BLOCAGE_MS;
  const echecs = (recent && !l.bloque_jusqua ? l.echecs : 0) + 1;
  const bloque = echecs >= MAX_ECHECS;
  const { error } = await supabase()
    .from("tentatives_connexion")
    .upsert({
      cle,
      echecs: bloque ? 0 : echecs,
      derniere_tentative: new Date(maintenant).toISOString(),
      bloque_jusqua: bloque ? new Date(maintenant + BLOCAGE_MS).toISOString() : null,
    });
  if (error) throw new Error(error.message);
  return bloque;
}

export async function effacer(cle: string) {
  await supabase().from("tentatives_connexion").delete().eq("cle", cle);
}
