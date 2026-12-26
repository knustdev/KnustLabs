/**
 * On /projetos/:slug and /servicos/:slug the first tour screen is the LCP candidate, but its URL only shows up after the app script runs. The build
 * writes the hashed names into a meta tag and public/theme-init.js turns the one for the current path into a preload.
 */
export const FIRST_SCREENS: Record<string, string> = {
  notascan: 'login',
  conciliadorzero: 'previa',
  xtconta: 'upload',
  'knust-ai-setup': 'produto',
};

interface BuiltAsset {
  fileName: string;
  originalFileNames?: readonly string[];
}

/** Service pages with a tour, to the project whose first screen opens it. */
export const SERVICE_FIRST_SCREENS: Record<string, string> = {
  'automatizacao-de-processos': 'conciliadorzero',
  'agentes-de-ia': 'knust-ai-setup',
  'desenvolvimento-de-software': 'xtconta',
};

/** "projetos/slug" or "servicos/slug" to [wide, phone] URL. */
export function firstScreenMap(assets: readonly BuiltAsset[]): Record<string, [string, string]> {
  const url = (source: string) => {
    const found = assets.find((a) => a.originalFileNames?.some((name) => name.endsWith(`assets/showcase/${source}.webp`)));
    return found && `/${found.fileName}`;
  };
  const map: Record<string, [string, string]> = {};
  for (const [slug, id] of Object.entries(FIRST_SCREENS)) {
    const wide = url(`${slug}/${id}`);
    const phone = url(`${slug}/${id}-mobile`);
    if (wide && phone) map[`projetos/${slug}`] = [wide, phone];
  }
  for (const [service, project] of Object.entries(SERVICE_FIRST_SCREENS)) {
    const shots = map[`projetos/${project}`];
    if (shots) map[`servicos/${service}`] = shots;
  }
  return map;
}
