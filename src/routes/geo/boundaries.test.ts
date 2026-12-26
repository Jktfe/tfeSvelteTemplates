import { expect, it, vi } from "vitest";
import regions from "./boundaries/regions.geojson?raw";
import countries from "./boundaries/countries.geojson?raw";
import { load as loadPage } from "./+page.server";

it.each(["Regions", "Countries"])(
  "keeps the correct map offline when %s is unavailable",
  (missing) => {
    const fetch = vi.fn(async (url: string) => {
      if (url.includes(missing)) throw new Error("Offline");
      return new Response(url.includes("Regions") ? regions : countries);
    });
    const load: (event: {
      fetch: typeof fetch;
    }) => ReturnType<typeof loadPage> = loadPage;
    const data = load({ fetch });
    expect(
      data.geojson?.features.map((f) => f.properties?.RGN22CD).sort(),
    ).toEqual(Array.from({ length: 9 }, (_, i) => "E1200000" + (i + 1)));
    expect(
      data.countriesGeojson?.features.map((f) => f.properties?.CTRY22NM).sort(),
    ).toEqual(["England", "Northern Ireland", "Scotland", "Wales"]);
    expect(fetch).not.toHaveBeenCalled();
  },
);
