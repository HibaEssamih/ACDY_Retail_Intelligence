import { test } from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  enrich,
  norm,
  duplicate,
  classify,
  distance,
  group,
  match,
  today,
  statuses,
  kinds,
  results,
} from "./engine.ts";
const rows = enrich(seed(), {});
const event = (kind, result = 0, age = 2) => ({
  date: today(age),
  source: kinds[kind],
  kind: kinds[kind],
  result: results[result],
});
test("normalisation", () =>
  assert.equal(norm(" L’Ateliér - Maârif"), "lateliermaarif"));
test("doublons", () => {
  assert.ok(duplicate(rows[2], rows.at(-3)));
  assert.ok(!duplicate(rows[0], rows[1]));
});
test("contrôle récent, expiration et corroboration", () => {
  for (const [i, events] of [
    [0, [event(0)]],
    [1, [event(2), event(3)]],
    [2, [event(2), event(2)]],
    [2, [event(0, 0, 130)]],
    [3, [event(3, 1)]],
    [4, [event(7, 2)]],
  ])
    assert.equal(classify(events).status, statuses[i]);
});
test("contradiction et arbitrage", () => {
  const e = [event(2), event(7, 2)];
  assert.equal(classify(e).status, statuses[2]);
  assert.equal(classify([event(1, 0, 0), ...e]).status, statuses[0]);
});
test("distance en mètres", () =>
  assert.ok(Math.abs(distance([0, 0], [0, 0.01]) - 1112) < 1));
test("agrégats et séparation", () => {
  assert.equal(rows.length, 127);
  assert.equal(group(rows, "brand").length, 30);
  assert.equal(seed(false).stores.length, 0);
});
test("filtres combinés", () =>
  assert.equal(
    rows.filter((r) => match(r, { q: "maarif", segment: "Premium" })).length,
    4,
  ));
