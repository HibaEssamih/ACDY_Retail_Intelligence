import ExcelJS from "exceljs";
import Papa from "papaparse";
import {
  Fields,
  Store,
  Study,
  cols,
  group,
  unique,
  active,
  statuses,
  located,
  today,
} from "../engine";
import type { Content } from "pdfmake/interfaces";
export async function read(file: File): Promise<Fields[]> {
  if (file.name.toLowerCase().endsWith("csv"))
    return Papa.parse<Fields>(await file.text(), {
      header: true,
      skipEmptyLines: "greedy",
    }).data;
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.getWorksheet("Points de vente") || book.worksheets[0],
    rr: Fields[] = [];
  sheet.eachRow((row, n) => {
    if (n === 1) return;
    const r: Fields = {};
    row.eachCell(
      (c, i) =>
        (r[sheet.getRow(1).getCell(i).text] =
          c.value instanceof Date
            ? c.value.toISOString().slice(0, 10)
            : c.text),
    );
    rr.push(r);
  });
  return rr;
}
function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function generate(
  type: string,
  rows: Store[],
  s: Study,
  p: Fields,
  sections: string[],
  notes: string[],
) {
  const date = today(),
    disclosure = s.demo
      ? "Démonstration · données fictives"
      : "Données terrain · couverture partielle",
    file = "ACDY-" + (s.demo ? "DEMO-" : "") + date + "." + type;
  const events = s.events.filter((e) => rows.some((r) => r.id === e.store));
  const stores = rows.map((r) => [
    disclosure,
    r.id,
    ...Object.keys(cols).map((k) =>
      r[k] && ["lat", "lng", "rating", "reviews", "sources"].includes(k)
        ? Number(r[k])
        : r[k] || "",
    ),
    r.reason,
  ]);
  const header = ["Classification", "ID", ...Object.values(cols), "Motif"];
  if (type === "csv")
    return save(
      new Blob(
        [
          "\ufeff",
          Papa.unparse([header, ...stores], {
            delimiter: ";",
            escapeFormulae: true,
          }),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
      file,
    );
  const n = rows.length,
    ok = rows.filter(active).length,
    brands = group(rows, "brand"),
    zones = group(rows, "zone"),
    review = rows.filter((r) => r.status === statuses[2]);
  const intro = [
    ["Points de vente", n],
    ["Enseignes", brands.length],
    ["Quartiers renseignés", unique(rows, "zone").length],
    ["Activité confirmée ou probable", ok],
    ["À vérifier", review.length],
    ["Sans adresse", rows.filter((r) => !r.address).length],
  ];
  const method = [
    "Périmètre exporté · " +
      n +
      " fiches de " +
      s.city +
      " au " +
      s.updated.slice(0, 10) +
      ".",
    "Contrôle direct sous " +
      (p.days || 30) +
      " jours. Activité probable si deux origines distinctes concordent sous " +
      (p.fresh || 90) +
      " jours, dont un signal propre au magasin.",
    "Les contradictions non résolues appellent un contrôle humain. Les doublons possibles sont comptés jusqu’à fusion.",
    "Le relevé peut être incomplet. Les implantations observées ne mesurent ni la demande, ni les ventes, ni les parts de marché.",
  ];
  if (type === "xlsx") {
    const book = new ExcelJS.Workbook();
    function sheet(name: string, h: string[], data: unknown[][]) {
      const w = book.addWorksheet(name, {
        views: [{ state: "frozen", ySplit: 1 }],
      });
      w.addRow(h);
      for (const row of data)
        w.addRow(
          row.map((v) =>
            typeof v === "string" && /^https?:\/\//.test(v)
              ? { text: v, hyperlink: v }
              : typeof v === "string" &&
                  /^\d{4}-\d\d-\d\d$/.test(v) &&
                  Number.isFinite(Date.parse(v))
                ? new Date(v)
                : v,
          ),
        );
      w.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: h.length },
      };
      w.columns.forEach((c, i) => {
        c.width = Math.max(
          19,
          Math.min(76, ...[h, ...data].map((r) => String(r[i]).length + 3)),
        );
        c.alignment = { vertical: "middle", wrapText: true };
      });
      w.eachRow((r, j) => {
        r.height = j === 1 ? 28 : 46;
        r.eachCell((c) => {
          if (c.value instanceof Date) c.numFmt = "dd/mm/yyyy";
          c.font = {
            name: "Calibri",
            size: 11,
            bold: j === 1,
            color: {
              argb:
                j === 1 ? "FFFFFFFF" : c.hyperlink ? "FF087F70" : "FF102A35",
            },
          };
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: {
              argb: j === 1 ? "FF102A35" : j % 2 ? "FFF0F7F6" : "FFFFFFFF",
            },
          };
        });
      });
    }
    sheet(
      "Synthèse",
      ["Indicateur", "Valeur"],
      [["Étude", s.name], ["Données", disclosure], ["Édition", date], ...intro],
    );
    sheet("Points de vente", header, stores);
    for (const [key, title] of [
      ["brand", "Enseignes"],
      ["zone", "Quartiers"],
    ])
      sheet(
        title,
        [
          title,
          "Points",
          "Actifs ou probables",
          "En centre",
          "À vérifier",
          "Segments",
          "Couverture",
        ],
        group(rows, key).map(([v, c]) => {
          const rr = rows.filter((r) => (r[key] || "Non renseigné") === v);
          return [
            v,
            c,
            rr.filter(active).length,
            rr.filter((r) => r.mall).length,
            rr.filter((r) => r.status === statuses[2]).length,
            unique(rr, "segment").join(", "),
            unique(rr, key === "zone" ? "brand" : "zone").join(", "),
          ];
        }),
      );
    sheet(
      "Sources",
      ["Source", "Type", "Fiche", "Date"],
      events
        .filter((e) => e.kind !== "Note")
        .map((e) => [e.source, e.kind, e.store, e.date]),
    );
    sheet(
      "Vérifications",
      ["Fiche", "Date", "Méthode", "Résultat", "Analyste", "Commentaire"],
      events.map((e) => [
        e.store,
        e.date,
        e.kind,
        e.result,
        e.author,
        e.comment,
      ]),
    );
    sheet(
      "Méthodologie",
      ["ACDY · " + disclosure],
      method.map((x) => [x]),
    );
    return save(new Blob([await book.xlsx.writeBuffer()]), file);
  }
  const pdf = (await import("pdfmake/build/pdfmake")).default,
    fonts = (await import("pdfmake/build/vfs_fonts")).default;
  pdf.vfs = fonts as unknown as Record<string, string>;
  const content: Content[] = [
    {
      text: p.company || "ACDY Consulting",
      fontSize: 19,
      bold: true,
      color: "#087f70",
    },
    { text: "ÉTUDE DE MARCHÉ", characterSpacing: 2, margin: [0, 145, 0, 14] },
    { text: s.name, fontSize: 34, bold: true },
    { text: s.city + ", " + (s.meta.country || "Maroc"), fontSize: 22 },
    { text: disclosure, margin: [0, 64, 0, 12], color: "#087f70", bold: true },
    "Préparé pour " + (p.prepared || "Yousri Hajri") + "   /   " + date,
  ];
  function page(title: string, ...body: Content[]) {
    if (!sections.length || sections.includes(title))
      content.push(
        {
          text: title,
          pageBreak: "before",
          fontSize: 24,
          bold: true,
          margin: [0, 0, 0, 25],
        },
        ...body,
      );
  }
  function grid(h: string[], rr: unknown[][]): Content {
    return {
      table: {
        headerRows: 1,
        widths: h.map(() => "*"),
        body: [
          h.map((text) => ({
            text,
            color: "white",
            fillColor: "#102A35",
            bold: true,
          })),
          ...rr.map((row) =>
            row.map((v) => String(v || (v === 0 ? "0" : "—"))),
          ),
        ],
      },
      layout: "lightHorizontalLines",
      fontSize: 9,
    };
  }
  const chart = (arr: [string, number][]): Content[] =>
    arr.slice(0, 12).map(([text, v]) => ({
      columns: [
        { text, width: 140 },
        {
          canvas: [
            {
              type: "rect",
              x: 0,
              y: 2,
              w: (v / arr[0][1]) * 250,
              h: 10,
              color: "#087F70",
            },
          ],
          width: 270,
        },
        { text: String(v), bold: true },
      ],
      margin: [0, 7, 0, 7],
    }));
  const finding =
    brands[0][0] +
    " compte " +
    brands[0][1] +
    " points dans la sélection. " +
    zones[0][0] +
    " regroupe " +
    zones[0][1] +
    " fiches.";
  page(
    "Synthèse exécutive",
    finding,
    grid(["Indicateur", "Relevé"], intro),
    ...notes,
  );
  page(
    "Méthodologie",
    ...method.map((text) => ({ text, marginBottom: 16 })),
    grid(["Origine", "Observations"], group(events, "kind")),
  );
  const points = rows.filter(located),
    xx = points.map((r) => +r.lng),
    yy = points.map((r) => +r.lat),
    scale = Math.min(
      435 / (Math.max(...xx) - Math.min(...xx) || 1),
      200 / (Math.max(...yy) - Math.min(...yy) || 1),
    );
  page(
    "Cartographie",
    "Schéma des coordonnées · nord en haut · " + points.length + " points",
    {
      canvas: [
        { type: "rect", x: 0, y: 0, w: 460, h: 225, color: "#edf3f4" },
        ...points.map((r, i) => ({
          type: "ellipse" as const,
          x: 12 + (xx[i] - Math.min(...xx)) * scale,
          y: 12 + (Math.max(...yy) - yy[i]) * scale,
          r1: 3,
          r2: 3,
          color: active(r) ? "#087f70" : "#db9634",
        })),
      ],
    },
    "Vert · activité confirmée ou probable     /     Ocre · autres statuts",
    ...chart(zones),
  );
  page(
    "Analyse concurrentielle",
    "Principales enseignes par nombre d’implantations recensées",
    ...chart(brands),
    grid(["Segment", "Points"], group(rows, "segment")),
  );
  page(
    "Fiabilité des données",
    grid(["Statut", "Nombre"], group(rows, "status")),
    "Fiches sans source · " + rows.filter((r) => !+r.sources).length,
    grid(
      ["Priorités de contrôle", "Motif"],
      review.slice(0, 8).map((r) => [r.name, r.reason]),
    ),
  );
  page(
    "Conclusions",
    finding,
    method[3],
    "Prochaine enquête · vérifier les " +
      review.length +
      " dossiers incertains, confirmer les fermetures et contrôler les adresses manquantes avant toute décision.",
    ...chart(group(rows, "type")),
  );
  page(
    "Répertoire",
    grid(
      ["ID", "Point", "Quartier", "Adresse", "Activité"],
      rows.map((r) => [r.id, r.name, r.zone, r.address, r.status]),
    ),
  );
  page(
    "Sources",
    grid(
      ["ID", "Origine / URL", "Date", "Observation"],
      events
        .filter((e) => e.kind !== "Note")
        .map((e) => [e.store, e.source, e.date, e.result]),
    ),
  );
  pdf
    .createPdf({
      pageSize: "A4",
      pageMargins: [55, 65, 55, 58],
      defaultStyle: { color: "#102a35", lineHeight: 1.4, fontSize: 11 },
      footer: (i, total) => ({
        text:
          "ACDY     /     " +
          disclosure +
          "                                      " +
          i +
          "   /   " +
          total,
        fontSize: 9,
        margin: [55, 15],
      }),
      content,
    })
    .download(file);
}
