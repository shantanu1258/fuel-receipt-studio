import assert from "node:assert/strict";
import test from "node:test";
import { calculateFuelQuantity } from "../app/fuel-calculator.ts";

test("the calculator derives the sample HP volume", () => {
  const result = calculateFuelQuantity("110.89", "3824.60");
  assert.equal(result.ok, true);
  assert.equal(result.formatted, "34.49");
});

test("money parsing preserves valid cents and leading zeros", () => {
  assert.deepEqual(calculateFuelQuantity(" 000.10 ", "000.30"), { ok: true, quantity: 3, formatted: "3.00" });
  assert.equal(calculateFuelQuantity(".50", "1").formatted, "2.00");
  assert.equal(calculateFuelQuantity("100.", "2500.00").formatted, "25.00");
  assert.equal(calculateFuelQuantity("3", "10").formatted, "3.33");
  assert.equal(calculateFuelQuantity("2", "6.67").formatted, "3.34");
});

test("zero, negative, nonfinite and invalid inputs do not produce a usable quantity", () => {
  for (const value of ["", "0", "0.00", "-10", "Infinity", "NaN", "abc", "1,000", "1.234", "1e6", "999999999999999999"]) {
    for (const args of [[value, "100"], ["100", value]]) {
      const result = calculateFuelQuantity(...args);
      assert.equal(result.ok, false);
      assert.ok(result.error);
      assert.equal(result.formatted, undefined);
    }
  }
});
