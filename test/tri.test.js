const test = require("node:test"), assert = require("node:assert/strict"), { triLen, triPos, triGive, triTier } = require("../src/tricore.js");
const W = { k: "tri", n: 10, ord: ["row", "ski", "bike"] };
test("triangle: where the athlete is at each moment", () => {
  assert.equal(triLen(W), 2340); const at = s => { const p = triPos(W, s); return [p.r, p.rest ? "rest" : p.m, Math.round(p.left), p.next]; };
  assert.deepEqual(at(0), [0, "row", 60, "ski"]); assert.deepEqual(at(60), [0, "ski", 60, "bike"]); assert.deepEqual(at(179), [0, "bike", 1, "rest"]);
  assert.deepEqual(at(190), [0, "rest", 50, "row"]); assert.deepEqual(at(240), [1, "row", 60, "ski"]); assert.deepEqual(at(2339), [9, "bike", 1, ""]);
  assert.equal(triPos(W, 2339).done, false); assert.equal(triPos(W, 2340).done, true);
});
test("triangle: calories go to the right round", () => {
  assert.deepEqual(triGive(W, "ski", 70, 70.3, 1), [[0, 1]]);
  assert.deepEqual(triGive(W, "ski", 120.2, 120.6, 1), [[0, 1]]);          // the last pull shows a moment later
  assert.deepEqual(triGive(W, "ski", 290, 290.3, 1), [[1, 1]]);            // a little early for round 2 (starts at 300)
  assert.deepEqual(triGive(W, "row", 30, 400, 30), [[0, 10], [1, 20]]);    // a long Bluetooth break over two rounds
  assert.deepEqual(triGive(W, "bike", 2345, 2346, 2), [[9, 2]]); assert.deepEqual(triGive(W, "row", 5, 6, 0), []);
  for (let c = 1; c < 60; c++) assert.equal(triGive(W, "row", 47, 1700, c).reduce((s, x) => s + x[1], 0), c);
});
test("triangle: levels", () => { assert.deepEqual([11.9, 12, 14.99, 15, 18, 20, 25].map(x => triTier("m", x)), ["", "V2", "V2", "V4", "V6", "V8", "V8"]); assert.deepEqual([9, 12, 15, 17].map(x => triTier("w", x)), ["V2", "V4", "V6", "V8"]); });
