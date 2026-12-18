export type Fields = Record<string, string>;
export type Point = [number, number];
export type Store = Fields & { id: string };
export type Study = {
  id: string;
  name: string;
  city: string;
  demo: boolean;
  archived?: boolean;
  meta: Fields;
  stores: Store[];
  events: Fields[];
  updated: string;
};
export const today = (days = 0) =>
  new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
export const zones: Record<string, Point> = {
  Maârif: [33.583, -7.638],
  Gauthier: [33.591, -7.632],
  Racine: [33.589, -7.646],
  Anfa: [33.589, -7.66],
  "Aïn Diab": [33.58, -7.685],
  Bourgogne: [33.6, -7.645],
  "Centre-ville": [33.594, -7.613],
  "Sidi Maârouf": [33.521, -7.646],
  Californie: [33.533, -7.621],
  Oasis: [33.556, -7.633],
  "Hay Hassani": [33.555, -7.681],
  Belvédère: [33.593, -7.594],
};
export const malls: Record<string, Point> = {
  "Morocco Mall": [33.575, -7.707],
  AnfaPlace: [33.598, -7.665],
  "Marina Shopping": [33.61, -7.622],
  "Tachfine Center": [33.589, -7.586],
};
export const labels: Fields = {
  name: "Point de vente",
  brand: "Enseigne",
  zone: "Quartier",
  address: "Adresse",
  type: "Type",
  segment: "Positionnement",
  mall: "Centre commercial",
  phone: "Téléphone",
  site: "Site internet",
  instagram: "Instagram",
  lat: "Latitude",
  lng: "Longitude",
  rating: "Note moyenne",
  reviews: "Nombre d’avis",
  lastReview: "Dernier avis",
};
export const cols: Fields = {
  ...labels,
  status: "Activité",
  confidence: "Confiance",
  sources: "Sources",
  date: "Dernier signal",
};
export const statuses = [
  "Activité confirmée",
  "Activité probable",
  "À vérifier",
  "Fermeture temporaire signalée",
  "Fermeture définitive signalée",
];
export const colors = [
  "#08735f",
  "#259eac",
  "#d99326",
  "#ce6734",
  "#8b6571",
  "#5475af",
  "#748d62",
];
export const kinds = [
  "Téléphone",
  "Visite terrain",
  "Localisateur",
  "Annuaire",
  "Google Places",
  "Avis",
  "Réseau social",
  "Annonce officielle",
  "Autre",
  "Note",
];
export const results = [
  "Ouvert",
  "Fermeture temporaire",
  "Fermeture définitive",
  "À vérifier",
  "Contexte",
];
export const norm = (x = "") =>
  x
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
export function distance(a: Point, b: Point) {
  const r = Math.PI / 180;
  return (
    12742000 *
    Math.asin(
      Math.sqrt(
        Math.sin(((a[0] - b[0]) * r) / 2) ** 2 +
          Math.cos(a[0] * r) *
            Math.cos(b[0] * r) *
            Math.sin(((a[1] - b[1]) * r) / 2) ** 2,
      ),
    )
  );
}
export const pos = (s: Fields): Point => [+s.lat, +s.lng];
export const located = (s: Fields) =>
  !!(s.lat && s.lng && Math.abs(+s.lat) <= 90 && Math.abs(+s.lng) <= 180);
export const duplicate = (a: Fields, b: Fields) =>
  a.id !== b.id &&
  ((!!a.placeId && a.placeId === b.placeId) ||
    norm(a.name) === norm(b.name) ||
    (norm(a.brand) === norm(b.brand) &&
      ((!!norm(a.phone) && norm(a.phone) === norm(b.phone)) ||
        (a.address && norm(a.address) === norm(b.address)) ||
        (located(a) && located(b) && distance(pos(a), pos(b)) < 65))));
export const unique = (rows: Fields[], key: string) =>
  Array.from(new Set(rows.map((r) => r[key]).filter(Boolean)));
export function group(rows: Fields[], k: string) {
  const m = new Map<string, number>();
  for (const r of rows) {
    const v = r[k] || "Non renseigné";
    m.set(v, (m.get(v) || 0) + 1);
  }
  return [...m].sort((a, b) => b[1] - a[1]);
}
export const active = (s: Fields) => statuses.slice(0, 2).includes(s.status);
export const match = (s: Fields, f: Fields) =>
  Object.entries(f).every(
    ([k, v]) =>
      !v ||
      (k === "q"
        ? norm([s.name, s.brand, s.address, s.zone, s.mall].join(" ")).includes(
            norm(v),
          )
        : k === "sources"
          ? +s.sources >= +v
          : k === "date"
            ? s.date >= v
            : k === "source"
              ? s.types.split("|").includes(v)
              : s[k] === v),
  );
export function classify(events: Fields[], days = 30, fresh = 90) {
  const all = events
    .filter((e) => e.kind !== "Note")
    .sort((a, b) => b.date.localeCompare(a.date));
  const recent = all.filter(
    (e) => e.date >= today(fresh) && e.result !== results[4],
  );
  const positives = recent.filter((e) => e.result === results[0]);
  const negatives = recent.filter((e) =>
    results.slice(1, 3).includes(e.result),
  );
  const direct = positives.find(
    (e) => kinds.slice(0, 2).includes(e.kind) && e.date >= today(days),
  );
  const origins = new Set(
    positives.map((e) =>
      norm(e.source.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]),
    ),
  );
  let i = 2,
    reason = "Signaux absents, incomplets ou trop anciens.";
  if (recent[0]?.result === results[3])
    reason = "Contrôle demandé par un analyste.";
  else if (direct && (!negatives.length || direct.date > negatives[0].date)) {
    i = 0;
    reason =
      "Confirmation directe par " +
      direct.kind.toLowerCase() +
      " le " +
      direct.date +
      ", sans opposition aussi récente.";
  } else if (
    negatives.length &&
    (positives.length || unique(negatives, "result").length > 1)
  )
    reason = "Sources contradictoires à départager par un contrôle direct.";
  else if (
    negatives.some((e) => kinds.slice(0, 5).concat(kinds[7]).includes(e.kind))
  ) {
    i = results.indexOf(negatives[0].result) + 2;
    reason = "Fermeture signalée sans confirmation contraire récente.";
  } else if (
    origins.size >= 2 &&
    positives.some((e) => ![kinds[5], kinds[6]].includes(e.kind))
  ) {
    i = 1;
    reason =
      origins.size +
      " origines distinctes concordantes sur cette adresse. Pas de contrôle direct récent.";
  }
  return {
    status: statuses[i],
    confidence: i === 0 ? "Élevé" : i === 2 ? "Faible" : "Moyen",
    reason,
    sources: String(unique(all, "source").length),
    types: unique(all, "kind").join("|"),
    date: all[0]?.date || "",
  };
}
export function enrich(s: Study, settings: Fields): Store[] {
  return s.stores.map((r) => ({
    ...r,
    ...classify(
      s.events.filter((e) => e.store === r.id),
      +settings.days || 30,
      +settings.fresh || 90,
    ),
  }));
}
export function seed(demo = true): Study {
  const s: Study = {
    id: demo ? "demo" : "real",
    demo,
    name: demo ? "Prêt-à-porter féminin" : "Prêt-à-porter féminin · Terrain",
    city: "Casablanca",
    meta: { country: "Maroc", sector: "Prêt-à-porter féminin" },
    stores: [],
    events: [],
    updated: today(),
  };
  if (!demo) return s;
  const names =
    "Noria Atelier|Velisse|Dar Silène|Louma Studio|Maison Orya|Nélyne|Sable & Soie|Rive Neuve|Miraéa|Alma Tiss|Kenza Ligne|Orma Rue|Tila Nord|Casa Brume|Zelinaé|Selva Lys|Lune Safran|Aube 27|Vert Riad|Rose Nacre|Ondaï|Mai Yara|Linéor|Beldi Muse|Trame Ocre|Écrin Lys|Azelis|Yna Sol|Nila Coton|Mina Sève".split(
      "|",
    );
  let rand = 43;
  const jitter = () => (rand = (rand * 16807) % 2147483647) / 2147483647 - 0.5;
  names.forEach((brand, b) => {
    for (
      let j = 0;
      j <
      ([12, 11, 10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2][
        b
      ] || 1);
      j++
    ) {
      const n = s.stores.length,
        id = "D" + (101 + n),
        z = (b * 5 + j) % 12,
        zone = Object.keys(zones)[z],
        mall =
          n % 3 !== 1
            ? (
                {
                  4: "Morocco Mall",
                  3: "AnfaPlace",
                  6: "Marina Shopping",
                  11: "Tachfine Center",
                } as Fields
              )[z] || ""
            : "";
      const [x, y] = malls[mall] || zones[zone],
        d = mall ? 0.001 : 0.009;
      s.stores.push({
        id,
        brand,
        name: brand + " · " + (mall || zone),
        zone,
        mall,
        address: n % 13 ? "Secteur " + zone + " / " + id : "",
        segment: [
          "Premium",
          "Milieu de gamme",
          "Accessible",
          "Milieu de gamme",
        ][b % 4],
        type:
          b >= 22
            ? "Boutique indépendante"
            : mall
              ? "Galerie marchande"
              : "Boutique de rue",
        lat: (x + jitter() * d).toFixed(6),
        lng: (y + jitter() * d).toFixed(6),
      });
      function add(k: number, r: number, age: number) {
        s.events.push({
          store: id,
          kind: kinds[k],
          source: "Simulation · " + kinds[k],
          result: results[r],
          date: today(age),
          comment: "Exercice fictif " + id,
          author: "Démo",
        });
      }
      if (n % 17 === 0) {
        add(7, 2, 10);
        add(2, 0, 6);
      } else if (n % 19 === 0) add(7, 2, 3);
      else if (n % 13 === 0) add(3, 1, 8);
      else if (n % 7 === 0) add(2, 0, 136);
      else if (n % 11) {
        add(2, 0, 32 + (n % 18));
        add(3, 0, 15 + (n % 27));
        if (n % 5 < 3) add(1, 0, 1 + (n % 14));
      }
    }
  });
  for (const i of [2, 15, 29])
    s.stores.push({
      ...s.stores[i],
      id: "C" + i,
      name: s.stores[i].name + " (bis)",
    });
  return s;
}
export function inside([y, x]: Point, polygon: Point[]) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[i],
      [c, d] = polygon[j];
    if (a > y !== c > y && x < ((d - b) * (y - a)) / (c - a) + b) hit = !hit;
  }
  return hit;
}
