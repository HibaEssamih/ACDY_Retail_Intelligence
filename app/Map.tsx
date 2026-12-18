import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import { HeatLayer } from "leaflet.heat";
import { useEffect, useRef } from "react";
import {
  Store,
  Point,
  colors,
  statuses,
  zones,
  pos,
  located,
  unique,
} from "../engine";
export const modes = [
  "Activité",
  "Regroupement",
  "Carte de chaleur",
  "Enseignes",
  "Confiance",
  "Points de vente",
];
export default function Geo({
  rows,
  open,
  mode = "",
  polygon,
  palette,
  center,
  radius = 0,
  pick,
}: {
  rows: Store[];
  open: (s: Store) => void;
  mode?: string;
  polygon?: Point[];
  palette?: string[];
  center?: Point;
  radius?: number;
  pick?: (p: Point) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef({ open, pick });
  latest.current = { open, pick };
  const key = JSON.stringify([
    rows.map((r) => [
      r.id,
      r.lat,
      r.lng,
      r.status,
      r.name,
      r.sources,
      r.address,
    ]),
    center,
    radius,
    mode,
    palette,
    polygon,
    !!pick,
  ]);
  useEffect(() => {
    const host = ref.current!,
      map = L.map(host, {
        maxZoom: 18,
        minZoom: 2,
        zoomSnap: 0.25,
        scrollWheelZoom: false,
        zoomAnimation: false,
        attributionControl: false,
      });
    L.control.attribution({ prefix: false }).addTo(map);
    const geo = (x: number, y: number) => map.unproject([x * 256, y * 256], 13);
    const bounds = L.latLngBounds(geo(3915, 3281), geo(3930, 3287));
    L.imageOverlay("/casa.webp", bounds, {
      attribution:
        '<a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    }).addTo(map);
    const rr = rows.filter(located);
    const area = L.latLngBounds(rr.map(pos));
    if (center && radius) {
      map.setView(center, 13);
      const circle = L.circle(center, {
        radius,
        color: colors[0],
        weight: 2,
      }).addTo(map);
      map.fitBounds(circle.getBounds(), { padding: [15, 15] });
    } else if (rr.length)
      map.fitBounds(area, { padding: [32, 32], maxZoom: 15 });
    else map.setView([33.581, -7.637], 12);
    const labels = L.layerGroup().addTo(map);
    function names() {
      labels.clearLayers();
      for (const [name, p] of Object.entries(zones)) {
        const x = document.createElement("span");
        x.textContent = name;
        L.marker([p[0] + 0.006, p[1]], {
          icon: L.divIcon({ html: x, className: "town", iconSize: [104, 16] }),
          interactive: false,
          keyboard: false,
          pane: "shadowPane",
        }).addTo(labels);
      }
    }
    names();
    const layer =
      mode === modes[1]
        ? new MarkerClusterGroup({
            maxClusterRadius: 30,
            showCoverageOnHover: false,
            iconCreateFunction: (c) =>
              L.divIcon({
                className: "cluster",
                html: String(c.getChildCount()),
                iconSize: [32, 32],
              }),
          })
        : L.layerGroup();
    if (mode === modes[2])
      (
        new HeatLayer(rr.map(pos), {
          radius: 26,
          blur: 19,
          maxZoom: 13,
          minOpacity: 0.45,
        }) as unknown as L.Layer
      ).addTo(map);
    else
      rr.forEach((r) => {
        const i =
          mode === modes[3]
            ? (palette || unique(rr, "brand")).indexOf(r.brand) % colors.length
            : mode === modes[4]
              ? ["Élevé", "Moyen", "Faible"].indexOf(r.confidence)
              : mode === modes[5]
                ? 0
                : statuses.indexOf(r.status);
        const text = document.createElement("div");
        text.textContent = [
          r.name,
          r.address,
          r.status,
          r.sources + " source(s)",
        ]
          .filter(Boolean)
          .join(" · ");
        const marker = L.marker(pos(r), {
          icon: L.divIcon({
            className: "pin",
            html: '<i style="background:' + colors[i] + '"></i>',
            iconSize: [15, 15],
          }),
        })
          .bindTooltip(text)
          .on("click", () => {
            map.panTo(pos(r));
            latest.current.open(r);
          });
        layer.addLayer(marker);
      });
    (layer as unknown as L.Layer).addTo(map);
    if (polygon?.length) {
      L.polygon(polygon, { color: colors[0], interactive: false }).addTo(map);
      polygon.forEach((v) =>
        L.circleMarker(v, {
          radius: 4,
          color: colors[0],
          interactive: false,
        }).addTo(map),
      );
    }
    if (pick)
      map.on("click", (e) =>
        latest.current.pick?.([e.latlng.lat, e.latlng.lng]),
      );
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(host);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [key]);
  return <div className="geo" ref={ref} />;
}
