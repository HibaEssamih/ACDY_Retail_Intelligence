"use client";
import { useState as state, useEffect, ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  Layers,
  Map as MapIcon,
  Store as Shop,
  Tags,
  ChartNoAxesCombined,
  MapPinned,
  MessagesSquare,
  ShieldCheck,
  Database,
  FileChartColumn,
  Settings,
  PanelLeft,
  Search,
  Download,
  ArrowUpRight,
  Maximize,
  Plus,
  X,
  SlidersHorizontal,
  ChevronRight,
  Check,
  ScanSearch,
  MapPin,
  CalendarDays,
  ArrowRight,
} from "lucide-react";
import {
  Fields,
  Store,
  Study,
  Point,
  inside,
  active,
  unique,
  group,
  match,
  duplicate,
  located,
  distance,
  pos,
  norm,
  today,
  enrich,
  statuses,
  kinds,
  results,
  colors,
  labels,
  cols,
  seed,
  zones,
} from "../engine";
const Geo = dynamic(() => import("./Map"), { ssr: false });
const titles = [
  "Vue d’ensemble",
  "Études de marché",
  "Cartographie",
  "Points de vente",
  "Enseignes",
  "Analyse concurrentielle",
  "Analyse territoriale",
  "Assistant d’analyse",
  "Vérification des données",
  "Sources",
  "Rapports et exports",
  "Paramètres",
];
const paths =
  "dashboard studies map stores brands competition territories assistant verification sources reports settings".split(
    " ",
  );
const icons = [
  LayoutDashboard,
  Layers,
  MapIcon,
  Shop,
  Tags,
  ChartNoAxesCombined,
  MapPinned,
  MessagesSquare,
  ShieldCheck,
  Database,
  FileChartColumn,
  Settings,
];
const modes = [
  "Activité",
  "Regroupement",
  "Carte de chaleur",
  "Enseignes",
  "Confiance",
  "Points de vente",
];
const questions = [
  "Quelles sont les enseignes les plus présentes à Casablanca ?",
  "Quels quartiers regroupent le plus de boutiques ?",
  "Compare les implantations des deux premières enseignes.",
  "Quels magasins nécessitent une vérification manuelle ?",
  "Quelles boutiques indépendantes à Maârif ?",
  "Combien de points de vente en centres commerciaux ?",
  "Quels sont les signaux contradictoires ?",
  "Quels quartiers concentrent les enseignes premium ?",
  "Quelles adresses sont manquantes ?",
];
const fmt = (d: string) =>
  d ? d.slice(0, 10).split("-").reverse().join("/") : "—";
const percent = (a: number, b: number) =>
  Math.round((100 * a) / (b || 1)) + " %";
const defaultCols = [
  "name",
  "zone",
  "type",
  "status",
  "confidence",
  "sources",
  "date",
];
const tag = (s: string) => (
  <span className="status">
    <i style={{ background: colors[statuses.indexOf(s)] }} />
    {s}
  </span>
);
function select(
  value: string,
  choices: string[],
  change: (v: string) => void,
  hint = "",
) {
  return (
    <select
      aria-label={hint || value}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      {hint && <option value="">{hint}</option>}
      {choices.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function field(
  name: string,
  k: string,
  obj: Fields,
  set: (o: Fields) => void,
  choices?: string[],
  type = "text",
  required = false,
) {
  const change = (v: string) => set({ ...obj, [k]: v });
  return (
    <label key={k}>
      {name}
      {choices ? (
        select(obj[k] || "", choices, change, obj[k] ? "" : name)
      ) : (
        <input
          required={required}
          type={type}
          value={obj[k] || ""}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </label>
  );
}
function bars(
  rows: Store[],
  k: string,
  max = 8,
  click?: (v: string) => void,
  multi = false,
) {
  const data = group(rows, k).slice(0, max);
  return (
    <div className="bars">
      {data.map(([v, n], i) => (
        <button key={v} disabled={!click} onClick={() => click?.(v)}>
          <span title={v}>{v}</span>
          <em>
            <b
              style={{
                width: percent(n, data[0][1]),
                background: multi ? colors[i % 7] : undefined,
              }}
            />
          </em>
          <strong>{n}</strong>
        </button>
      ))}
    </div>
  );
}
function panel(title: string, content: ReactNode, action?: ReactNode) {
  return (
    <section>
      <header>
        <h3>{title}</h3>
        {action}
      </header>
      {content}
    </section>
  );
}
const empty = (
  <p className="empty">
    Aucun résultat dans ce périmètre. Ajustez les filtres ou ajoutez des
    données.
  </p>
);
type Data = {
  studies: Study[];
  settings: Fields;
  google: boolean;
  ai: boolean;
};
async function post(payload: object) {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok)
    throw Error(
      res.status === 409
        ? "Étude modifiée ailleurs. Rechargez la page."
        : "Action impossible. Vérifiez les données et la configuration.",
    );
  return res.json();
}
export default function Page() {
  const [data, setData] = state<Data>(),
    [id, setId] = state("demo"),
    [p, page] = state(0),
    [small, collapse] = state(false),
    [present, show] = state(false),
    [modal, pop] = state(""),
    [rid, record] = state(""),
    [f, filter] = state<Fields>({}),
    [mode, layer] = state(modes[0]),
    [center, locate] = state<Point>(),
    [radius, range] = state(0),
    [hidden, hide] = state(false),
    [draft, edit] = state<Fields>({}),
    [msg, notify] = state(""),
    [sort, order] = state(""),
    [pg, paginate] = state(0),
    [columns, visible] = state(defaultCols),
    [checked, check] = state<string[]>([]),
    [brands, choose] = state<string[]>([]),
    [areas, area] = state<string[]>([]),
    [ask, query] = state(""),
    [history, remember] = state<string[]>([]),
    [ans, answer] = state(""),
    [scope, limit] = state<string[]>(),
    [step, next] = state(0),
    [input, load] = state<Fields[]>([]),
    [mapping, mapFields] = state<Fields>({}),
    [report, include] = state<string[]>([]),
    [notes, add] = state<string[]>([]),
    [places, google] = state<Fields[]>([]),
    [search, find] = state(""),
    [intent, parse] = state(""),
    [polygon, draw] = state<Point[]>([]),
    [brandName, viewBrand] = state("");
  const s = data?.studies.find((t) => t.id === id) || data?.studies[0],
    prefs = data?.settings || {};
  function go(i: number, r = "") {
    find("");
    page(i);
    pop("");
    record(r);
    paginate(0);
    window.history.pushState(null, "", "/" + paths[i] + (r ? "/" + r : ""));
    window.scrollTo(0, 0);
  }
  function reset() {
    filter({});
    range(0);
    locate(undefined);
    limit(undefined);
    check([]);
    paginate(0);
    choose([]);
    area([]);
  }
  function switchTo(key: string) {
    setId(key);
    localStorage.study = key;
    reset();
    remember([]);
    answer("");
    add([]);
    query("");
    google([]);
    go(0);
  }
  useEffect(() => {
    function route() {
      const [, path, id] = location.pathname.split("/");
      page(Math.max(0, paths.indexOf(path)));
      record(id || "");
      pop("");
    }
    route();
    fetch("/api")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setId(
          location.pathname === "/demo"
            ? "demo"
            : localStorage.study || d.settings.default || "demo",
        );
      })
      .catch(() => notify("Base indisponible"));
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") pop("");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        pop("Recherche");
      }
    }
    window.addEventListener("keydown", keys);
    window.addEventListener("popstate", route);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("popstate", route);
    };
  }, []);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => notify(""), 3600);
      return () => clearTimeout(t);
    }
  }, [msg]);
  if (!data || !s)
    return (
      <main className="loading">
        {msg || "ACDY   /   Chargement de l’étude…"}
      </main>
    );
  const study = s;
  async function save(
    t: Study = study,
    action = "save",
    dest = "",
    settings?: Fields,
  ) {
    try {
      const d = await post({ action, s: t, settings });
      setData(d);
      pop("");
      if (dest) switchTo(dest);
      notify("Modifications enregistrées");
      return true;
    } catch (e) {
      notify(String(e));
      return false;
    }
  }
  const all = enrich(s, prefs),
    rows = all.filter(
      (r) =>
        match(r, f) &&
        (!scope || scope.includes(r.id)) &&
        (!radius ||
          !center ||
          (located(r) && distance(center, pos(r)) <= radius)),
    );
  const current = all.find((r) => r.id === rid),
    selected = rows.filter((r) => checked.includes(r.id)),
    n = rows.length,
    ok = rows.filter(active).length,
    review = rows.filter((r) => r.status === statuses[2]),
    conflicts = review.filter((r) => r.reason.includes("contradictoires")),
    top = group(rows, "brand"),
    neighborhoods = group(rows, "zone"),
    dupes = all.flatMap((a, i) =>
      all
        .slice(i + 1)
        .filter((b) => duplicate(a, b) && !s.meta[a.id + b.id])
        .map((b) => [a, b]),
    );
  function set(k: string, v: string) {
    filter({ ...f, [k]: v });
    paginate(0);
    check([]);
  }
  function drill(k: string, v: string, i = 3) {
    set(k, v);
    go(i);
  }
  function open(r: Store) {
    record(r.id);
    pop("Fiche");
  }
  function subset(rs: Store[], i: number) {
    limit(rs.map((r) => r.id));
    go(i);
  }
  async function download(
    type: string,
    rr = selected.length ? selected : rows,
    sections: string[] = [],
  ) {
    if (!rr.length) return notify("Aucune ligne à exporter");
    try {
      notify("Préparation du fichier…");
      await (
        await import("./exports")
      ).generate(type, rr, study, prefs, sections, notes);
      notify("Fichier généré");
    } catch (e) {
      notify(String(e));
    }
  }
  function action(title: string, fn: () => void) {
    return (
      <button className="link" onClick={fn}>
        {title}
        <ArrowUpRight />
      </button>
    );
  }
  const filters = (
    <>
      {s.meta.saved && (
        <button
          onClick={() => {
            reset();
            filter(JSON.parse(s.meta.saved));
          }}
        >
          Rappeler les critères enregistrés
        </button>
      )}
      <input
        placeholder="Nom, adresse, quartier…"
        value={f.q || ""}
        onChange={(e) => set("q", e.target.value)}
      />
      {[
        "zone",
        "segment",
        "brand",
        "status",
        "type",
        "mall",
        "confidence",
        "source",
      ].map((k) => (
        <div key={k}>
          {select(
            f[k] || "",
            k === "source" ? unique(s.events, "kind") : unique(all, k).sort(),
            (v) => set(k, v),
            cols[k] || "Type de source",
          )}
        </div>
      ))}
      {field(
        "Minimum de sources",
        "sources",
        f,
        (o) => set("sources", o.sources),
        undefined,
        "number",
      )}
      {field(
        "Signal depuis le",
        "date",
        f,
        (o) => set("date", o.date),
        undefined,
        "date",
      )}
      <button onClick={reset}>Réinitialiser les filtres</button>
      {Object.values(f).some(Boolean) && (
        <button
          onClick={() =>
            save({ ...s, meta: { ...s.meta, saved: JSON.stringify(f) } })
          }
        >
          Enregistrer les critères
        </button>
      )}
    </>
  );
  const chips = (
    <div className="flex">
      {Object.entries(f).map(
        ([k, v]) =>
          v && (
            <button key={k} onClick={() => set(k, "")}>
              {cols[k] || "Filtre"} · {v}
              <X />
            </button>
          ),
      )}
      {scope && (
        <button onClick={() => limit(undefined)}>
          Sélection <X />
        </button>
      )}
      {!!radius && center && (
        <button onClick={() => range(0)}>
          {radius} m <X />
        </button>
      )}
    </div>
  );
  const activeFilters = !!(Object.values(f).some(Boolean) || scope || radius);
  function table(rr: Store[], full = false) {
    const cc = full ? columns : defaultCols.filter((k) => k !== "type");
    const sorted = sort
      ? [...rr].sort(
          (a, b) =>
            (sort.startsWith("-") ? -1 : 1) *
            (a[sort.replace("-", "")] || "").localeCompare(
              b[sort.replace("-", "")] || "",
              "fr",
              { numeric: true },
            ),
        )
      : rr;
    const start = full
      ? Math.min(pg, Math.max(0, Math.ceil(rr.length / 15) - 1)) * 15
      : 0;
    if (!rr.length) return empty;
    return (
      <>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {full && (
                  <th>
                    <input
                      type="checkbox"
                      checked={rr.every((r) => checked.includes(r.id))}
                      onChange={(e) =>
                        check(e.target.checked ? rr.map((r) => r.id) : [])
                      }
                    />
                  </th>
                )}
                {cc.map((k) => (
                  <th key={k}>
                    <button onClick={() => order(sort === k ? "-" + k : k)}>
                      {cols[k]} {sort === k ? "↑" : sort === "-" + k ? "↓" : ""}
                    </button>
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.slice(start, full ? start + 15 : undefined).map((r) => (
                <tr key={r.id} onClick={() => (full ? go(3, r.id) : open(r))}>
                  {full && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={checked.includes(r.id)}
                        onChange={(e) =>
                          check(
                            e.target.checked
                              ? [...checked, r.id]
                              : checked.filter((x) => x !== r.id),
                          )
                        }
                      />
                    </td>
                  )}
                  {cc.map((k) => (
                    <td key={k}>
                      {k === "status"
                        ? tag(r.status)
                        : k === "date"
                          ? fmt(r.date)
                          : r[k] || "—"}
                    </td>
                  ))}
                  <td>
                    <button aria-label={"Fiche " + r.name}>
                      <ChevronRight />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {full && (
          <footer>
            <span>
              {start + 1} – {Math.min(start + 15, rr.length)} sur {rr.length}
            </span>
            <button disabled={!start} onClick={() => paginate(start / 15 - 1)}>
              Précédent
            </button>
            <button
              disabled={start + 15 >= rr.length}
              onClick={() => paginate(start / 15 + 1)}
            >
              Suivant
            </button>
          </footer>
        )}
      </>
    );
  }
  const legend = (
    <div className="legend">
      {statuses.map((v, i) => (
        <span key={v}>
          <i style={{ background: colors[i] }} />
          {
            [
              "Confirmée",
              "Probable",
              "À vérifier",
              "Ferm. temp.",
              "Ferm. déf.",
            ][i]
          }
        </span>
      ))}
    </div>
  );
  const counts = statuses.map((v) => rows.filter((r) => r.status === v).length);
  let sum = 0;
  const donut = (
    <div
      className="ring"
      style={{
        background:
          "conic-gradient(" +
          counts
            .map(
              (v, i) => colors[i] + " 0 " + (sum += (v / (n || 1)) * 100) + "%",
            )
            .join(",") +
          ")",
      }}
    >
      <div>
        <strong>{percent(ok, n)}</strong>en activité*
      </div>
    </div>
  );
  const metrics = [
    ["Points de vente", n, "Recensés dans la zone", Shop],
    ["Enseignes", top.length, "Enseignes distinctes", Tags],
    [
      "Activité confirmée ou probable",
      ok,
      percent(ok, n) + " du relevé",
      ShieldCheck,
    ],
    [
      "À vérifier",
      review.length,
      conflicts.length + " contradictions",
      ScanSearch,
    ],
    ["Quartiers", unique(rows, "zone").length, "Zones couvertes", MapPinned],
  ] as const;
  const dashboard = (
    <>
      <div className="metrics">
        {metrics.map(([v, num, sub, Icon], i) => (
          <button
            key={v}
            onClick={() =>
              i === 2 ? subset(rows.filter(active), 3) : go([3, 4, 3, 8, 6][i])
            }
          >
            <span>
              <Icon />
              {v}
            </span>
            <strong>{num}</strong>
            <small>{sub}</small>
          </button>
        ))}
      </div>
      <div className="mainGrid">
        {panel(
          "Répartition géographique",
          <>
            <div className="mapBox">
              <Geo rows={rows} open={open} mode="Activité" />
            </div>
            {legend}
          </>,
          action("Explorer", () => go(2)),
        )}
        {panel(
          "Enseignes les plus représentées",
          <>
            <small>Nombre de points de vente</small>
            {bars(rows, "brand", 8, (v) => drill("brand", v))}
          </>,
          action("Comparer", () => go(5)),
        )}
      </div>
      <div className="thirds">
        {panel(
          "Fiabilité des données",
          <>
            <div className="flex quality">
              {donut}
              <div>
                {statuses.map((v, i) => (
                  <button key={v} onClick={() => drill("status", v)}>
                    {legend.props.children[i]}
                    <b>{counts[i]}</b>
                  </button>
                ))}
              </div>
            </div>
            <small>* Activité confirmée ou probable</small>
          </>,
        )}
        {panel(
          "Répartition par quartier",
          bars(rows, "zone", 6, (v) => drill("zone", v, 2)),
        )}
        {panel(
          "Positionnement des enseignes",
          <>
            {bars(rows, "segment", 4, (v) => drill("segment", v), true)}
            <h3>Typologie des points de vente</h3>
            {bars(rows, "type", 4, (v) => drill("type", v), true)}
          </>,
        )}
      </div>
      {n > 0 &&
        panel(
          "À retenir de cette étude",
          <div className="thirds">
            {[
              [
                neighborhoods[0][0] +
                  " regroupe " +
                  neighborhoods[0][1] +
                  " des " +
                  n +
                  " implantations.",
                "zone",
                neighborhoods[0][0],
              ],
              [
                top[0][0] +
                  " arrive en tête avec " +
                  top[0][1] +
                  " adresses recensées.",
                "brand",
                top[0][0],
              ],
              [
                review.length + " fiches nécessitent une vérification.",
                "status",
                statuses[2],
              ],
            ].map(([t, k, v]) => (
              <div key={k}>
                {t}
                {action("Voir les données", () => drill(k, v))}
              </div>
            ))}
          </div>,
        )}
      {panel(
        "Derniers points de vente analysés",
        table(
          [...rows].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
        ),
        action("Répertoire", () => go(3)),
      )}
    </>
  );
  const map = (
    <div className={"atlas " + (hidden ? "hidden" : "")}>
      {!hidden && (
        <section>
          <header>
            <h3>{n} résultats</h3>
            <button onClick={() => hide(true)}>
              <PanelLeft />
            </button>
          </header>
          <div className="stack">{filters}</div>
          {rows.map((r) => (
            <button className="item" key={r.id} onClick={() => open(r)}>
              {r.name}
            </button>
          ))}
        </section>
      )}
      <section>
        <div className="flex">
          {hidden && (
            <button onClick={() => hide(false)}>
              <SlidersHorizontal />
            </button>
          )}
          {select(mode, modes, layer)}
          {select(
            radius ? radius + " m" : "",
            ["500 m", "1000 m", "2000 m", "5000 m"],
            (v) => range(parseInt(v) || 0),
            "Rayon",
          )}
          {!!radius && <small>Cliquez sur le fond pour fixer le centre</small>}
          <button onClick={() => download("xlsx")}>Excel · {n}</button>
        </div>
        <Geo
          rows={rows}
          open={open}
          mode={mode}
          radius={radius}
          center={center}
          pick={radius ? locate : undefined}
        />
        {mode === modes[0] ? (
          legend
        ) : mode === modes[3] || mode === modes[4] ? (
          <div className="legend">
            {(mode === modes[3]
              ? unique(rows, "brand")
              : ["Élevé", "Moyen", "Faible"]
            ).map((v, i) => (
              <span key={v}>
                <i style={{ background: colors[i % 7] }} />
                {v}
              </span>
            ))}
          </div>
        ) : (
          <small>
            Implantations recensées · {rows.filter(located).length}{" "}
            géolocalisées
          </small>
        )}
        {radius > 0 && center && (
          <button onClick={() => pop("Analyse de la zone sélectionnée")}>
            {n} points · {top.length} enseignes · {ok} actifs ou probables{" "}
            <ArrowRight />
          </button>
        )}
      </section>
    </div>
  );
  function verify(r: Store, note = false) {
    record(r.id);
    edit({
      store: r.id,
      kind: note ? "Note" : kinds[0],
      date: today(),
      result: note ? "Contexte" : results[0],
      author: "Yousri Hajri",
      source: note ? "Interne" : "",
    });
    pop(note ? "Ajouter une note" : "Vérification manuelle");
  }
  function editStore(r?: Store) {
    edit(
      r
        ? { ...s!.stores.find((t) => t.id === r.id) }
        : { id: crypto.randomUUID() },
    );
    pop("Point de vente");
  }
  const method =
    "Contrôle direct sous " +
    (prefs.days || 30) +
    " jours, sinon deux origines concordantes sous " +
    (prefs.fresh || 90) +
    " jours pour une activité probable. Une opposition non résolue impose une revue. Les horaires seuls ne suffisent pas.";
  function profile(r: Store) {
    const missing = Object.keys(labels).filter((k) => !r[k]);
    return (
      <div className="stack">
        <h2>{r.name}</h2>
        <div className="flex">
          {tag(r.status)} · {r.confidence} · {fmt(r.date)}
        </div>
        <article>
          {r.reason}
          <details>
            <summary>Comprendre cette évaluation</summary>
            {method}
          </details>
        </article>
        <div className="flex">
          <button className="primary" onClick={() => verify(r)}>
            Vérification manuelle
          </button>
          <button onClick={() => verify(r, true)}>Ajouter une note</button>
          <button onClick={() => editStore(r)}>Modifier</button>
          {modal && <button onClick={() => go(3, r.id)}>Fiche complète</button>}
        </div>
        <h3>Sources et historique · {r.sources}</h3>
        {!+r.sources && <small>Aucune source documentée</small>}
        {study.events
          .filter((e) => e.store === r.id)
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((e, i) => (
            <article key={i}>
              <b>
                {e.kind} · {e.result}
              </b>
              <p>{e.comment}</p>
              {!study.demo && /^https?:\/\//.test(e.source) ? (
                <a href={e.source} target="_blank" rel="noreferrer">
                  {e.source}
                </a>
              ) : (
                e.source
              )}
              <small>
                {fmt(e.date)} · {e.author}
              </small>
            </article>
          ))}
        {located(r) && (
          <div className="mini">
            <Geo rows={[r]} open={open} />
          </div>
        )}
        <div className="two">
          {Object.keys(labels)
            .filter((k) => r[k])
            .map((k) => (
              <div key={k}>
                <small>{labels[k]}</small>
                {!study.demo && /^https?:\/\//.test(r[k]) ? (
                  <a href={r[k]} target="_blank" rel="noreferrer">
                    {r[k]}
                  </a>
                ) : (
                  r[k]
                )}
              </div>
            ))}
        </div>
        {!study.demo && located(r) && (
          <a
            href={"https://maps.google.com/?q=" + pos(r).join(",")}
            target="_blank"
            rel="noreferrer"
          >
            Google Maps
          </a>
        )}
        <small>
          À compléter · {missing.map((k) => labels[k]).join(", ") || "Rien"}
        </small>
        <div className="flex">
          <button
            onClick={() =>
              save({
                ...study,
                events: [
                  {
                    store: r.id,
                    kind: "Autre",
                    date: today(),
                    source: "Interne",
                    result: results[3],
                    author: "Yousri Hajri",
                  },
                  ...study.events,
                ],
              })
            }
          >
            Marquer pour vérification
          </button>
          <button
            onClick={() => {
              choose([r.brand]);
              go(5);
            }}
          >
            Comparer l’enseigne
          </button>
        </div>
        <h3>Même enseigne</h3>
        {all
          .filter((a) => a.brand === r.brand && a.id !== r.id)
          .map((a) => (
            <button key={a.id} onClick={() => open(a)}>
              {a.name}
            </button>
          ))}
      </div>
    );
  }
  const isZone = p === 6,
    key = isZone ? "zone" : "brand",
    other = isZone ? "brand" : "zone",
    options = unique(rows, key),
    picked = isZone ? areas : brands,
    change = isZone ? area : choose,
    compare = picked.some((v) => options.includes(v))
      ? picked.filter((v) => options.includes(v))
      : options.slice(0, isZone ? 2 : 3),
    cr = rows.filter((r) => compare.includes(r[key]));
  function stats(rr: Store[]) {
    const rated = rr.filter((r) => r.rating),
      m = rr.length;
    return [
      m,
      unique(rr, other).length,
      rr.filter(active).length,
      rr.filter((r) => r.type?.includes("indépendante")).length,
      rr.filter((r) => r.mall).length,
      rr.filter((r) => r.type === "Boutique de rue").length,
      rr.filter((r) => r.status === statuses[2]).length,
      percent(rr.filter((r) => +r.sources).length, m),
      percent(rr.filter((r) => r.address && located(r) && r.segment).length, m),
      rated.length
        ? (
            rated.reduce((a, r) => a + Number(r.rating), 0) / rated.length
          ).toFixed(1)
        : "—",
      rr.some((r) => r.reviews)
        ? rr.reduce((a, r) => a + Number(r.reviews || 0), 0)
        : "—",
      unique(rr, "segment").join(", "),
    ];
  }
  const comparison = (
    <>
      {panel(
        "Périmètre de comparaison",
        <div className="flex">
          {compare.map((v, i) => (
            <button
              key={v}
              onClick={() => change(compare.filter((x) => x !== v))}
            >
              <i style={{ background: colors[i] }} />
              {v}
              <X />
            </button>
          ))}
          {compare.length < (isZone ? 3 : 5) && (
            <>
              <input
                placeholder="Ajouter à la comparaison"
                list="choices"
                value={search}
                onChange={(e) => {
                  const v = e.target.value;
                  if (options.includes(v) && !compare.includes(v)) {
                    change([...compare, v]);
                    find("");
                  } else find(v);
                }}
              />
              <datalist id="choices">
                {options
                  .filter((x) => !compare.includes(x))
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </datalist>
            </>
          )}
          <button onClick={() => download("xlsx", cr)}>
            Exporter le comparatif
          </button>
        </div>,
      )}
      {isZone && (
        <div className="flex">
          <button
            onClick={() => {
              edit({});
              pop("Étudier une implantation");
            }}
          >
            Étudier une implantation
          </button>
          <button
            onClick={() => {
              edit({ test: "Boutique éphémère" });
              pop("Préparer un test de marché");
            }}
          >
            Préparer un test de marché
          </button>
        </div>
      )}
      <div className="two">
        {panel(
          "Indicateurs comparés",
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Indicateur</th>
                  {compare.map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  "Points de vente",
                  cols[other] + "s",
                  "Confirmés ou probables",
                  "Indépendants",
                  "En centre commercial",
                  "En rue",
                  "À vérifier",
                  "Avec source",
                  "Adresse, GPS et segment",
                  "Note moyenne",
                  "Avis",
                  "Positionnement",
                ].map((v, i) => (
                  <tr key={v}>
                    <td>{v}</td>
                    {compare.map((x) => (
                      <td key={x}>
                        {stats(cr.filter((r) => r[key] === x))[i]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        )}
        {panel(
          "Implantations recensées",
          <>
            <div className="mini">
              <Geo
                rows={cr}
                open={open}
                mode={isZone ? "Activité" : "Enseignes"}
                palette={compare}
              />
            </div>
            {bars(cr, key, 5, undefined, true)}
            <p>
              {group(cr, key)[0]?.[0]} compte {group(cr, key)[0]?.[1] || 0} des{" "}
              {cr.length} points comparés. Ces relevés ne mesurent ni la demande
              ni les parts de marché.
            </p>
          </>,
        )}
      </div>
      {panel(
        isZone ? "Répartition par segment" : "Couverture par quartier",
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{isZone ? "Segment" : "Quartier"}</th>
                {compare.map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {unique(cr, isZone ? "segment" : "zone").map((v) => (
                <tr key={v}>
                  <td>{v}</td>
                  {compare.map((x) => {
                    const rr = cr.filter(
                      (r) =>
                        r[key] === x && r[isZone ? "segment" : "zone"] === v,
                    );
                    return (
                      <td
                        key={x}
                        style={{ background: rr.length ? "#daf1eb" : "" }}
                      >
                        <button onClick={() => subset(rr, 3)}>
                          {rr.length}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )}
    </>
  );
  const qa = norm(ans + " " + intent),
    zonesAsked = unique(rows, "zone").filter((v) => qa.includes(norm(v))),
    brandsAsked = unique(rows, "brand").filter((v) => qa.includes(norm(v)));
  const qk = /quartier|zone/.test(qa) ? "zone" : "brand";
  let qr = rows.filter(
    (r) =>
      (!zonesAsked.length || zonesAsked.includes(r.zone)) &&
      (!brandsAsked.length || brandsAsked.includes(r.brand)) &&
      (!qa.includes("premium") || r.segment === "Premium") &&
      (!qa.includes("independan") || r.type?.includes("indépendante")) &&
      (!/centrecommercial|centrescommerciaux/.test(qa) || r.mall) &&
      (!/verifi/.test(qa) || r.status === statuses[2]) &&
      (!/contradic/.test(qa) || conflicts.includes(r)) &&
      (!/manquant/.test(qa) || !r.address) &&
      (!/milieudegamme/.test(qa) || r.segment === "Milieu de gamme") &&
      (!/accessible/.test(qa) || r.segment === "Accessible"),
  );
  if (qa.includes("compare") && !brandsAsked.length)
    qr = qr.filter((r) => top.slice(0, 2).some(([v]) => v === r.brand));
  const supported =
    !!(
      zonesAsked.length ||
      brandsAsked.length ||
      /enseigne|quartier|compare|verifi|independan|commercia|commerciau|contradic|manquant|combien|premium/.test(
        qa,
      )
    ) &&
    !/ventes|chiffre|loyer|revenu|trafic|demande|budget|rentab|clients/.test(
      qa,
    );
  const summary =
    qr.length +
    " points sur " +
    n +
    " · " +
    group(qr, qk)
      .slice(0, 3)
      .map(([v, c]) => v + " (" + c + ")")
      .join(" · ");
  async function run(q: string) {
    if (!q.trim()) return;
    let x = "";
    if (data?.ai && prefs.ai === "Oui")
      try {
        x = (await post({ action: "intent", q })).intent;
      } catch {
        notify("Mode local de secours");
      }
    parse(x);
    answer(q);
    query(q);
    remember([q, ...history.filter((t) => t !== q)]);
  }
  const assistant = (
    <div className="split">
      {panel(
        "Questions de recherche",
        <div className="stack">
          <textarea
            rows={3}
            placeholder="Votre question…"
            value={ask}
            onChange={(e) => query(e.target.value)}
          />
          <button className="primary" onClick={() => run(ask)}>
            Analyser <ArrowRight />
          </button>
          {history.length > 0 && <h3>Historique</h3>}
          {history.map((q) => (
            <button key={q} onClick={() => run(q)}>
              {q}
            </button>
          ))}
          <h3>Suggestions</h3>
          {questions.map((q) => (
            <button className="item" key={q} onClick={() => run(q)}>
              {q}
            </button>
          ))}
        </div>,
      )}
      {panel(
        intent ? "Interprétation OpenAI · calcul local" : "Analyse locale",
        !ans ? (
          <article>
            Choisissez une question pour examiner les {n} points du périmètre.
          </article>
        ) : (
          <>
            <h2>{ans}</h2>
            {supported ? (
              <>
                <p>{summary}</p>
                <small>
                  {fmt(s.updated)} · Couverture limitée aux fiches disponibles.{" "}
                  {qa.includes("manquant") ? "Champ examiné : adresse." : ""}
                </small>
                {bars(qr, qk)}
                <div className="flex">
                  <button onClick={() => subset(qr, 2)}>Carte</button>
                  <button onClick={() => subset(qr, 3)}>Points de vente</button>
                  <button
                    onClick={() => {
                      add([...notes, ans + " — " + summary]);
                      notify("Ajouté au rapport PDF");
                    }}
                  >
                    Ajouter au rapport
                  </button>
                  <button onClick={() => download("xlsx", qr)}>Excel</button>
                </div>
                <h3>Sources · ouvrir une fiche</h3>
                {table(qr)}
              </>
            ) : (
              <p>
                Question hors périmètre. Essayez une des questions proposées.
              </p>
            )}
          </>
        ),
      )}
    </div>
  );
  const events = s.events.filter(
    (e) => rows.some((r) => r.id === e.store) && e.kind !== "Note",
  );
  const registry = (
    <>
      {panel(
        "Comment les données sont-elles collectées ?",
        <>
          <p>
            Identification → collecte → normalisation → dédoublonnage →
            recoupement → contrôle d’activité → validation humaine.
          </p>
          <small>
            {s.demo
              ? "Sources simulées uniquement."
              : "Sources documentées par import et saisie manuelle."}{" "}
            Google Places · {data.google ? "clé configurée" : "non configuré"}
          </small>
          {!s.demo && data.google && (
            <>
              <div className="flex">
                <input
                  placeholder="Commerce et quartier"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
                <button
                  onClick={async () => {
                    try {
                      const out = await post({
                        action: "places",
                        q: search + " " + study.city,
                      });
                      google(
                        (out.places || []).map(
                          (x: {
                            displayName: { text: string };
                            googleMapsUri: string;
                            businessStatus: string;
                          }) => ({
                            name: x.displayName.text,
                            url: x.googleMapsUri,
                            status: x.businessStatus,
                          }),
                        ),
                      );
                      notify(
                        "1 requête · " +
                          (out.places?.length || 0) +
                          " résultats",
                      );
                    } catch (e) {
                      notify(String(e));
                    }
                  }}
                >
                  Rechercher avec Google Maps
                </button>
              </div>
              {places.map((x) => (
                <p key={x.url}>
                  <a href={x.url}>{x.name}</a> · {x.status}
                </p>
              ))}
            </>
          )}
        </>,
      )}
      {panel(
        "Registre des sources",
        <>
          {unique(events, "source").map((v) => {
            const ev = events.filter((e) => e.source === v),
              rs = rows.filter((r) => ev.some((e) => e.store === r.id));
            return (
              <article key={v}>
                <div className="flex">
                  <b>
                    {!s.demo && /^https?:\/\//.test(v) ? (
                      <a href={v} target="_blank" rel="noreferrer">
                        {v}
                      </a>
                    ) : (
                      v
                    )}
                  </b>
                  {unique(ev, "kind").join(", ")}
                  <small>
                    {fmt(unique(ev, "date").sort().pop() || "") +
                      " · " +
                      ((unique(ev, "date").sort().pop() || "") >=
                      today(+prefs.fresh || 90)
                        ? "Récent"
                        : "Ancien")}
                  </small>
                  {action(
                    rs.length + " points · " + percent(rs.length, n),
                    () => subset(rs, 3),
                  )}
                </div>
              </article>
            );
          })}
        </>,
      )}
    </>
  );
  const verification = (
    <>
      {panel(
        "Comment vérifiez-vous qu’un magasin est toujours en activité ?",
        <>
          <p>{method}</p>
          <div className="flex">
            {statuses.map((v, i) => (
              <button key={v} onClick={() => set("status", v)}>
                {tag(v)} · {counts[i]}
              </button>
            ))}
          </div>
        </>,
      )}
      {panel("Sources contradictoires · " + conflicts.length, table(conflicts))}
      {panel(
        "Doublons possibles · " + dupes.length,
        <>
          {dupes.map(([a, b]) => (
            <article key={a.id + b.id}>
              <div className="two">
                {[a, b].map((r) => (
                  <button key={r.id} onClick={() => open(r)}>
                    {r.name} · {r.address} · {r.sources} sources
                  </button>
                ))}
              </div>
              <div className="flex">
                <button
                  onClick={() =>
                    confirm(
                      "Rattacher les preuves à la première fiche et retirer la seconde ?",
                    ) &&
                    save({
                      ...s,
                      stores: s.stores.filter((r) => r.id !== b.id),
                      events: s.events.map((e) =>
                        e.store === b.id ? { ...e, store: a.id } : e,
                      ),
                    })
                  }
                >
                  Fusionner
                </button>
                <button
                  onClick={() =>
                    save({
                      ...s,
                      meta: { ...s.meta, [a.id + b.id]: "distinct" },
                    })
                  }
                >
                  Conserver les deux
                </button>
                <button onClick={() => notify("Dossier maintenu dans la file")}>
                  Examiner plus tard
                </button>
              </div>
            </article>
          ))}
        </>,
      )}
      {panel("File de vérification", table(review, true))}
    </>
  );
  const brandRows = rows.filter((r) => r.brand === brandName);
  const brandPage = panel(
    "Répertoire des enseignes · " + top.length,
    <div className="thirds">
      {top.map(([v, c]) => {
        const rr = rows.filter((r) => r.brand === v);
        return (
          <article key={v}>
            <h3>{v}</h3>
            <p>
              {c} points · {unique(rr, "zone").length} quartiers
            </p>
            <small>
              {unique(rr, "segment").join(", ")} · {rr.filter(active).length}{" "}
              actifs ou probables
            </small>
            <div className="flex">
              {action("Fiche enseigne", () => {
                viewBrand(v);
                pop("Fiche enseigne");
              })}
              {action("Comparer", () => {
                choose([v]);
                go(5);
              })}
            </div>
          </article>
        );
      })}
    </div>,
  );
  const studies = panel(
    "Portefeuille d’études",
    <>
      {data.studies.map((t) => (
        <article key={t.id}>
          <h3>{t.name}</h3>
          <p>
            {t.city} · {t.stores.length} points · {fmt(t.updated)} ·{" "}
            {t.demo ? "Démonstration" : "Réel"} {t.archived ? "· Archivée" : ""}
          </p>
          <div className="flex">
            {!t.archived && (
              <button onClick={() => switchTo(t.id)}>Ouvrir</button>
            )}
            <button
              onClick={() => {
                const name = prompt("Nom de l’étude", t.name);
                if (name?.trim()) save({ ...t, name });
              }}
            >
              Renommer
            </button>
            <button
              onClick={() =>
                save({
                  ...t,
                  id: crypto.randomUUID(),
                  name: t.name + " · Copie",
                  archived: false,
                })
              }
            >
              Dupliquer
            </button>
            {!["demo", "real"].includes(t.id) && (
              <>
                <button
                  onClick={() =>
                    save(
                      { ...t, archived: !t.archived },
                      "save",
                      s.id === t.id ? "demo" : "",
                    )
                  }
                >
                  {t.archived ? "Restaurer" : "Archiver"}
                </button>
                <button
                  onClick={() =>
                    confirm("Supprimer définitivement cette étude ?") &&
                    save(t, "delete", s.id === t.id ? "demo" : "")
                  }
                >
                  Supprimer
                </button>
              </>
            )}
          </div>
        </article>
      ))}
    </>,
    <button
      className="primary"
      onClick={() => {
        edit({
          city: "Casablanca",
          country: "Maroc",
          sector: "Prêt-à-porter féminin",
          date: today(),
          mode: "Démonstration",
          scope: "Toute la ville",
        });
        next(0);
        draw([]);
        pop("Nouvelle étude");
      }}
    >
      <Plus /> Nouvelle étude
    </button>,
  );
  const pdfSections = [
    "Synthèse exécutive",
    "Méthodologie",
    "Cartographie",
    "Analyse concurrentielle",
    "Fiabilité des données",
    "Conclusions",
    "Répertoire",
    "Sources",
  ];
  const reports = panel(
    "Générer un rapport",
    <div className="stack">
      <p>
        {n} points · {selected.length} sélectionnés · {notes.length} analyses
        ajoutées
      </p>
      <div className="flex">
        <button
          onClick={() => {
            reset();
            check([]);
          }}
        >
          Étude complète
        </button>
        {[3, 4, 2, 6].map((i) => (
          <button
            key={i}
            onClick={() => include([pdfSections[0], pdfSections[i]])}
          >
            {pdfSections[i]}
          </button>
        ))}
      </div>
      <h3>Sections du PDF · toutes par défaut</h3>
      {pdfSections.map((v) => (
        <label key={v}>
          <input
            type="checkbox"
            checked={!report.length || report.includes(v)}
            onChange={(e) =>
              include(
                e.target.checked
                  ? [...report, v]
                  : (report.length ? report : pdfSections).filter(
                      (t) => t !== v,
                    ),
              )
            }
          />
          {v}
        </label>
      ))}
      <div className="flex">
        {["pdf", "xlsx", "csv"].map((type) => (
          <button
            className="primary"
            key={type}
            onClick={() => download(type, undefined, report)}
          >
            <Download /> Générer {type.toUpperCase()}
          </button>
        ))}
      </div>
    </div>,
  );
  const settings = panel(
    "Préférences du cabinet",
    <form
      className="stack"
      key={JSON.stringify(prefs)}
      onSubmit={(e) => {
        e.preventDefault();
        const o = Object.fromEntries(new FormData(e.currentTarget)) as Fields;
        if (+o.days < 1 || +o.fresh < +o.days)
          return notify("Durées invalides");
        save(s, "settings", "", o);
      }}
    >
      {Object.entries({
        company: "Cabinet",
        days: "Contrôle direct (jours)",
        fresh: "Validité des indices (jours)",
        prepared: "Rapport préparé pour",
      }).map(([k, v], i) => (
        <label key={k}>
          {v}
          <input
            required
            name={k}
            type={i === 1 || i === 2 ? "number" : "text"}
            defaultValue={
              prefs[k] || ["ACDY Consulting", "30", "90", "Yousri Hajri"][i]
            }
          />
        </label>
      ))}
      <label>
        Étude par défaut
        <select name="default" defaultValue={prefs.default}>
          {data.studies
            .filter((t) => !t.archived)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Densité
        <select name="density" defaultValue={prefs.density}>
          <option>Standard</option>
          <option>Compacte</option>
        </select>
      </label>
      <p>
        Google Places · {data.google ? "clé configurée" : "non configuré"} ·
        OpenAI · {data.ai ? "clé configurée" : "non configuré"}
      </p>
      {data.ai && (
        <label>
          Transmettre les questions à OpenAI
          <select name="ai" defaultValue={prefs.ai}>
            <option>Non</option>
            <option>Oui</option>
          </select>
        </label>
      )}
      <button
        className="primary"
        onClick={() => localStorage.removeItem("study")}
      >
        Enregistrer
      </button>
      <button
        type="button"
        onClick={() =>
          confirm("Rétablir les 127 fiches de démonstration ?") &&
          save(s, "reset", "demo")
        }
      >
        Réinitialiser la démonstration
      </button>
    </form>,
  );
  const directory =
    current && p === 3 && location.pathname.startsWith("/stores/")
      ? panel(
          "Fiche du point de vente",
          profile(current),
          action("Retour", () => go(3)),
        )
      : panel(
          n + " points de vente",
          <>
            <div className="flex">
              <input
                placeholder="Rechercher…"
                value={f.q || ""}
                onChange={(e) => set("q", e.target.value)}
              />
              <button onClick={() => pop("Colonnes")}>Colonnes</button>
              <button onClick={() => go(2)}>Carte</button>
              <button onClick={() => download("xlsx")}>
                Excel {selected.length || ""}
              </button>
              <button onClick={() => download("csv")}>CSV</button>
              <button
                onClick={() => {
                  load([]);
                  edit({ policy: "Soumettre à vérification" });
                  pop("Importer");
                }}
              >
                Importer
              </button>
              <button className="primary" onClick={() => editStore()}>
                <Plus /> Ajouter
              </button>
            </div>
            {table(rows, true)}
          </>,
        );
  const pages = [
    dashboard,
    studies,
    map,
    directory,
    brandPage,
    comparison,
    comparison,
    assistant,
    verification,
    registry,
    reports,
    settings,
  ];
  const df = (
    v: string,
    k: string,
    arr?: string[],
    type?: string,
    req?: boolean,
  ) => field(v, k, draft, edit, arr, type, req);
  const valid = (r: Fields) =>
    r.name?.trim() &&
    r.brand?.trim() &&
    (!(r.lat || r.lng) || located(r)) &&
    (!r.site || /^https?:\/\//.test(r.site)) &&
    (!r.rating || (+r.rating >= 0 && +r.rating <= 5)) &&
    (!r.reviews || +r.reviews >= 0);
  const importCols = {
    ...labels,
    source: "Source",
    date: "Date ISO",
    result: "Résultat",
    kind: "Méthode",
  };
  const accepted: Store[] = [],
    newEvents: Fields[] = [];
  let duplicates = 0;
  if (modal === "Importer")
    input.forEach((row) => {
      const r: Store = { id: crypto.randomUUID() };
      Object.keys(importCols).forEach(
        (k) => (r[k] = row[mapping[k]]?.trim() || ""),
      );
      if (
        !s.demo &&
        (/démonstration|fictif|fictives/i.test(row.Classification || "") ||
          r.source?.startsWith("Simulation ·"))
      )
        return;
      if (
        !valid(r) ||
        (r.source &&
          (!/^\d{4}-\d\d-\d\d$/.test(r.date) ||
            !Number.isFinite(Date.parse(r.date)) ||
            r.date > today() ||
            !results.includes(r.result) ||
            !kinds.includes(r.kind)))
      )
        return;
      const existing = [...all, ...accepted].find((a) => duplicate(a, r));
      if (existing) duplicates++;
      if (existing && draft.policy === "Ignorer les correspondances") return;
      if (r.source)
        newEvents.push({
          store: r.id,
          source: r.source,
          date: r.date,
          result: r.result,
          kind: r.kind,
          author: "Import",
        });
      accepted.push(r);
    });
  const wizard = ["Paramètres", "Périmètre", "Critères", "Sources", "Synthèse"];
  function launch() {
    const demo = draft.mode === "Démonstration",
      t = seed(demo);
    if (
      !draft.name?.trim() ||
      !draft.city?.trim() ||
      (demo &&
        [draft.city, draft.country, draft.sector].join() !==
          "Casablanca,Maroc,Prêt-à-porter féminin")
    )
      return notify(
        "La démo couvre uniquement le prêt-à-porter féminin à Casablanca, Maroc. Vérifiez les champs.",
      );
    t.id = crypto.randomUUID();
    t.name = draft.name;
    t.city = draft.city;
    t.meta = { ...draft, polygon: JSON.stringify(polygon) };
    t.stores = t.stores.filter(
      (r) =>
        (draft.scope !== "Zone personnalisée" || inside(pos(r), polygon)) &&
        (!draft.zone || draft.scope !== "Quartier" || r.zone === draft.zone) &&
        (!draft.segment || r.segment === draft.segment) &&
        (!draft.type || r.type === draft.type) &&
        (!draft.brand || norm(r.brand).includes(norm(draft.brand))) &&
        (!draft.exclude || !norm(r.name).includes(norm(draft.exclude))) &&
        (draft.scope !== "Rayon" ||
          distance(pos(r), pos(draft)) <= +draft.radius),
    );
    t.events = t.events.filter((e) => t.stores.some((r) => r.id === e.store));
    save(t, "save", t.id);
  }
  const wizardView = (
    <div className="stack">
      <b>
        {step + 1} / 5 · {wizard[step]}
      </b>
      {
        [
          <>
            {df("Nom", "name")}
            {df("Client", "client")}
            {df("Pays", "country")}
            {df("Ville", "city")}
            {df("Secteur", "sector", [
              "Prêt-à-porter féminin",
              "Prêt-à-porter masculin",
              "Cosmétique",
              "Parfumerie",
              "Bijouterie",
              "Mobilier",
              "Électroménager",
              "Restauration",
              "Grande distribution",
              "Autre",
            ])}
            {df("Sous-catégorie", "sub")}
            {df("Description", "description")}
            {df("Référence", "date", undefined, "date")}
          </>,
          <>
            {df("Périmètre", "scope", [
              "Toute la ville",
              "Quartier",
              "Rayon",
              "Zone personnalisée",
            ])}
            {draft.scope === "Zone personnalisée" && (
              <>
                <small>Placez trois sommets ou plus sur la carte.</small>
                <div className="mini">
                  <Geo
                    rows={[]}
                    open={() => {}}
                    polygon={polygon}
                    pick={(point) => draw([...polygon, point])}
                  />
                </div>
                <button onClick={() => draw(polygon.slice(0, -1))}>
                  Annuler le dernier sommet
                </button>
              </>
            )}
            {draft.scope === "Quartier" &&
              df("Quartier", "zone", Object.keys(zones))}
            {draft.scope === "Rayon" && (
              <>
                {df("Rayon (m)", "radius", ["500", "1000", "2000", "5000"])}
                Cliquez sur le fond de carte
                <div className="mini">
                  <Geo
                    rows={[]}
                    center={located(draft) ? pos(draft) : undefined}
                    radius={+draft.radius}
                    pick={(a) =>
                      edit({ ...draft, lat: String(a[0]), lng: String(a[1]) })
                    }
                    open={() => {}}
                  />
                </div>
              </>
            )}
          </>,
          <>
            {df("Enseigne", "brand")}
            {df("Exclusion", "exclude")}
            {df("Type", "type", unique(all, "type"))}
            {df("Segment", "segment", unique(all, "segment"))}
          </>,
          <>
            {df("Provenance", "mode", [
              "Démonstration",
              "Réel · import ou saisie après création",
            ])}
            <p>
              Import Excel et CSV disponible dans Points de vente. Google Places
              · {data.google ? "clé configurée" : "non configuré"}
            </p>
          </>,
          <article>{Object.values(draft).filter(Boolean).join(" · ")}</article>,
        ][step]
      }
      <div className="flex">
        {step > 0 && <button onClick={() => next(step - 1)}>Retour</button>}
        <button
          className="primary"
          onClick={() => {
            if (
              step === 1 &&
              ((draft.scope === "Zone personnalisée" && polygon.length < 3) ||
                (draft.scope === "Rayon" &&
                  (!draft.radius || !located(draft))) ||
                (draft.scope === "Quartier" && !draft.zone))
            )
              return notify("Complétez le périmètre");
            if (step === 4) launch();
            else next(step + 1);
          }}
        >
          {step === 4 ? "Lancer l’analyse" : "Continuer"}
        </button>
      </div>
    </div>
  );
  const testRows = rows.filter((r) =>
    match(r, { zone: draft.zone, segment: draft.segment, type: draft.type }),
  );
  const margin = +draft.price - +draft.cost;
  const body: Record<string, ReactNode> = {
    "Fiche enseigne": (
      <>
        <h2>{brandName}</h2>
        <p>
          {brandRows.length} implantations · {brandRows.filter(active).length}{" "}
          confirmées ou probables · {unique(brandRows, "zone").length} quartiers
        </p>
        <div className="mini">
          <Geo rows={brandRows} open={open} />
        </div>
        {bars(brandRows, "type")}
        {bars(brandRows, "segment")}
        {bars(brandRows, "status")}
        {brandRows.map((r) => (
          <button key={r.id} onClick={() => open(r)}>
            {r.name}
          </button>
        ))}
        <button onClick={() => subset(brandRows, 3)}>
          Afficher le répertoire
        </button>
      </>
    ),
    "Nouvelle étude": wizardView,
    Fiche: current && profile(current),
    Filtres: filters,
    Exporter: reports,
    "Analyse de la zone sélectionnée": (
      <>
        {bars(rows, "brand")}
        {bars(rows, "segment")}
        {table(rows)}
      </>
    ),
    Recherche: (
      <>
        <input
          autoFocus
          value={search}
          placeholder="Enseigne, quartier…"
          onChange={(e) => find(e.target.value)}
        />
        {all
          .filter((r) => match(r, { q: search }))
          .slice(0, 25)
          .map((r) => (
            <button key={r.id} onClick={() => open(r)}>
              {r.name}
            </button>
          ))}
      </>
    ),
    Colonnes: Object.keys(cols).map((k) => (
      <label key={k}>
        <input
          type="checkbox"
          checked={columns.includes(k)}
          onChange={(e) =>
            visible(
              e.target.checked
                ? [...columns, k]
                : columns.filter((x) => x !== k),
            )
          }
        />
        {cols[k]}
      </label>
    )),
    "Point de vente": (
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid(draft))
            return notify("Nom, enseigne, coordonnées, URL ou note invalides");
          const r = draft as Store;
          save({ ...s, stores: [r, ...s.stores.filter((a) => a.id !== r.id)] });
        }}
      >
        {Object.entries(labels).map(([k, v]) =>
          df(v, k, undefined, "text", ["name", "brand"].includes(k)),
        )}
        <button className="primary">Enregistrer</button>
      </form>
    ),
    Importer: (
      <>
        <a href="/modele.csv" download>
          Modèle CSV
        </a>
        <p>
          CSV ou XLSX · première feuille.{" "}
          {s.demo ? "Import fictif uniquement." : "Données réelles uniquement."}
        </p>
        <input
          type="file"
          accept=".csv,.xlsx"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const rr = await (await import("./exports")).read(file);
              load(rr);
              mapFields(
                Object.fromEntries(
                  Object.entries(importCols).map(([k, v]) => [
                    k,
                    Object.keys(rr[0]).find((a) =>
                      [norm(k), norm(v)].includes(norm(a)),
                    ) || "",
                  ]),
                ),
              );
            } catch {
              load([]);
              notify("Fichier vide ou illisible");
            }
          }}
        />
        {input.length > 0 && (
          <>
            <div className="two">
              {Object.entries(importCols).map(([k, v]) => (
                <label key={k}>
                  {v}
                  {select(
                    mapping[k],
                    Object.keys(input[0]),
                    (x) => mapFields({ ...mapping, [k]: x }),
                    "Ignorer",
                  )}
                </label>
              ))}
            </div>
            {df("Doublons", "policy", [
              "Soumettre à vérification",
              "Ignorer les correspondances",
            ])}
            <article>
              {accepted.length} valides · {input.length - accepted.length}{" "}
              écartées · {duplicates} doublons possibles à examiner dans
              Vérification
            </article>
            {accepted.slice(0, 4).map((r) => (
              <small key={r.id}>
                {r.name} · {r.brand} · {r.zone}
              </small>
            ))}
            <button
              className="primary"
              disabled={!accepted.length}
              onClick={async () => {
                if (
                  await save({
                    ...s,
                    stores: [...s.stores, ...accepted],
                    events: [...s.events, ...newEvents],
                  })
                ) {
                  reset();
                  notify(
                    accepted.length +
                      " fiches importées · " +
                      duplicates +
                      " doublons possibles",
                  );
                }
              }}
            >
              Confirmer l’import
            </button>
          </>
        )}
      </>
    ),
    "Étudier une implantation": (
      <>
        {df("Type de marque", "brand")}
        {df("Clientèle cible", "target")}
        {df("Format", "type", unique(rows, "type"))}
        {df("Positionnement", "segment", unique(rows, "segment"))}
        {df("Zone", "zone", unique(rows, "zone"))}
        {df("Surface (m²)", "surface")}
        {df("Budget (MAD)", "budget")}
        <h3>Zones à enquêter</h3>
        {testRows.length ? bars(testRows, "zone", 3) : empty}
        <p>
          Classement par nombre de fiches du format, segment et quartier
          retenus. Les autres critères servent au cadrage. Mesurer sur place la
          fréquentation, les loyers, le pouvoir d’achat, l’accès, la demande et
          la disponibilité des locaux.
        </p>
      </>
    ),
    "Préparer un test de marché": (
      <>
        {df("Canal", "test", [
          "Boutique éphémère",
          "Distribution locale",
          "Vente en ligne",
          "Corner partenaire",
        ])}
        {Object.entries({
          budget: "Frais fixes budgétés (MAD)",
          duration: "Durée en jours",
          price: "Prix unitaire",
          cost: "Coût unitaire",
          units: "Stock",
          sales: "Ventes prévues",
          conversion: "Objectif de conversion (%)",
        }).map(([k, v]) => df(v, k, undefined, "number"))}
        {["budget", "price", "cost", "units", "sales"].every(
          (k) => draft[k] && +draft[k] >= 0,
        ) &&
          (+draft.sales > +draft.units ? (
            <p>Stock insuffisant</p>
          ) : (
            <article>
              Hypothèses personnelles · MAD
              <p>CA prévu · {+draft.price * +draft.sales}</p>
              <p>Marge brute · {margin * +draft.sales}</p>
              <p>
                Seuil ·{" "}
                {margin > 0
                  ? Math.ceil(+draft.budget / margin) + " unités"
                  : "inatteignable"}
              </p>
              Investissement initial ·{" "}
              {+draft.units * +draft.cost + +draft.budget} (stock et frais
              fixes)
            </article>
          ))}
      </>
    ),
  };
  if (["Ajouter une note", "Vérification manuelle"].includes(modal))
    body[modal] = (
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            draft.date > today() ||
            !draft.source.trim() ||
            !draft.comment?.trim()
          )
            return notify("Contrôlez la date et les justificatifs");
          save({ ...s, events: [draft, ...s.events] });
        }}
      >
        {draft.kind !== "Note" && (
          <>
            {df("Type", "kind", kinds.slice(0, -1))}
            {df("Résultat", "result", results)}
            {df("Source ou URL", "source", undefined, "text", true)}
          </>
        )}
        {df("Date", "date", undefined, "date", true)}
        {df("Commentaire", "comment", undefined, "text", true)}
        {df("Analyste", "author", undefined, "text", true)}
        <button className="primary">Enregistrer</button>
      </form>
    );
  return (
    <div
      className={
        "shell " +
        (small || present ? "small " : "") +
        (present ? "present " : "") +
        (prefs.density === "Compacte" ? "dense" : "")
      }
    >
      <aside>
        <div className="logo">
          <svg width="34" height="34" viewBox="0 0 36 36">
            <path d="M2 30L17 4l5 9-10 17z" fill="#66d6bd" />
            <path d="M17 30l8-13 8 13z" fill="white" />
          </svg>
          <div>
            ACDY<small>Retail Intelligence</small>
          </div>
        </div>
        {icons.map((Icon, i) => (
          <div key={i} className={"nav" + i}>
            {[0, 5, 8].includes(i) && (
              <small>
                {i === 0 ? "Navigation" : i === 5 ? "Analyse" : "Données"}
              </small>
            )}
            <button
              title={titles[i]}
              className={p === i ? "on" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              <span>{titles[i]}</span>
            </button>
          </div>
        ))}
        <button className="user" onClick={() => go(11)}>
          <b>YH</b>
          <span>
            Yousri Hajri<small>{prefs.company || "ACDY Consulting"}</small>
          </span>
        </button>
      </aside>
      <main>
        <nav>
          <button aria-label="Menu" onClick={() => collapse(!small)}>
            <PanelLeft />
          </button>
          <span>Études de marché</span>
          <ChevronRight />
          <select
            value={s.id}
            aria-label="Étude"
            onChange={(e) => switchTo(e.target.value)}
          >
            {data.studies
              .filter((t) => !t.archived)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
          {s.demo && <mark>Démonstration</mark>}
          <div className="spacer" />
          <button
            onClick={() => {
              find("");
              pop("Recherche");
            }}
          >
            <Search />
            <span>Rechercher　 Ctrl K</span>
          </button>
          <button
            title="Présentation"
            onClick={() => {
              show(!present);
              if (!present)
                document.documentElement.requestFullscreen?.().catch(() => {});
              else if (document.fullscreenElement) document.exitFullscreen();
            }}
          >
            <Maximize />
          </button>
          <button className="primary" onClick={() => pop("Exporter")}>
            <Download />
            <span>Exporter</span>
          </button>
        </nav>
        <div className="content">
          <header>
            <div>
              <h1>
                {p === 0
                  ? s.name
                  : p === 7
                    ? "Interroger les données de l’étude"
                    : titles[p]}
              </h1>
              <div className="meta">
                <MapPin />
                {s.city}, {s.meta.country || "Maroc"} <CalendarDays /> Mise à
                jour le {fmt(s.updated)}
              </div>
            </div>
            {![1, 11].includes(p) && (
              <button onClick={() => pop("Filtres")}>
                <SlidersHorizontal />
                Filtres
              </button>
            )}
          </header>
          {activeFilters && chips}
          {!n && ![1, 11, 3, 7, 9].includes(p) && empty}
          {pages[p]}
        </div>
      </main>
      {modal && (
        <div
          className="veil"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) pop("");
          }}
        >
          <div className="drawer stack" role="dialog" aria-label={modal}>
            <header>
              <h3>{modal}</h3>
              <button onClick={() => pop("")}>
                <X />
              </button>
            </header>
            {body[modal]}
          </div>
        </div>
      )}
      {msg && (
        <div className="toast">
          <Check />
          {msg}
        </div>
      )}
    </div>
  );
}
