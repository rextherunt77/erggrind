const test = require("node:test"), assert = require("node:assert/strict"), { qrCode } = require("../src/qr.js");
const show = m => m.map(r => r.map(x => x ? "#" : ".").join(""));
test("QR code: the same pattern as before, which two other readers could read", () => {
  const m = show(qrCode("https://example.org/give")); assert.equal(m.length, 25); assert.equal(m[0].slice(0, 8), "#######."); assert.equal(require("node:crypto").createHash("sha256").update(m.join("\n")).digest("hex").slice(0, 16), "3cd0fac0beb7c286");
});
test("QR code: grows with the text, and too long is refused", () => {
  assert.equal(qrCode("a").length, 21); assert.equal(qrCode("a".repeat(213)).length, 57); assert.equal(qrCode("a".repeat(214)), null);
});
