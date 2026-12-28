import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import {
  createCustomBlock, customReceiptSummary, duplicateCustomBlock, emptyCustomReceipt,
  hasCustomContent, hpStyleCustomReceipt, moveCustomBlock, normalizeCustomReceipt,
  defaultCustomPaper, normalizeCustomPaper,
} from "../app/custom-receipt.ts";

test("the HP-style starter is a valid editable document with placeholder identifiers", () => {
  const receipt = hpStyleCustomReceipt();
  assert.deepEqual(normalizeCustomReceipt(receipt), receipt);
  assert.equal(new Set(receipt.blocks.map((block) => block.id)).size, receipt.blocks.length);
  const summary = customReceiptSummary(receipt);
  assert.match(summary, /Local ID: 00000000/);
  assert.match(summary, /Volume\(L\): 00034\.49/);
  assert.match(summary, /Amount\(Rs\): 03824\.60/);
  assert.match(summary, /LST No:\nVAT No:/);
  assert.match(summary, /Printed on:\n20\/12\/26 19:17/);
  assert.match(summary, /HP-DEMO-001/);
  assert.ok(hasCustomContent(receipt, ""));
});

test("older v2 documents receive disabled paper branding without losing rows", () => {
  const receipt = hpStyleCustomReceipt();
  delete receipt.paper;
  const restored = normalizeCustomReceipt(receipt);
  assert.deepEqual(restored.paper, defaultCustomPaper());
  assert.deepEqual(restored.blocks, receipt.blocks);
  assert.equal(restored.paper.watermark.enabled, false);
  assert.equal(restored.paper.strip.enabled, false);
});

test("paper presets and their source notice are bundled locally", async () => {
  for (const name of ["hdfc-bank-logo.png", "hdfc-bank-logo-SOURCE.txt", "shell-paper-logo-color.png"]) {
    await access(new URL(`../public/${name}`, import.meta.url));
  }
});

test("paper artwork settings round-trip, including original color, tint, and zero opacity", () => {
  const receipt = hpStyleCustomReceipt();
  receipt.paper.watermark = { ...receipt.paper.watermark, enabled: true, source: "upload",
    image: { src: "data:image/png;base64,YWJj", name: "mark.png", width: 320, height: 240 },
    mode: "tint", color: "#123abc", opacity: 0, size: 50, gap: 0 };
  receipt.paper.strip = { ...receipt.paper.strip, enabled: true, source: "none", text: "My message", side: "left", width: 8, edgeInset: 3, textGap: 4 };
  const restored = normalizeCustomReceipt(JSON.parse(JSON.stringify(receipt)));
  assert.deepEqual(restored, receipt);
  assert.notEqual(restored.paper.watermark.image, receipt.paper.watermark.image);
  assert.doesNotMatch(customReceiptSummary(receipt), /My message/);
});

test("existing side strips retain their old layout when spacing controls are absent", () => {
  const receipt = hpStyleCustomReceipt();
  receipt.paper.strip.enabled = true;
  delete receipt.paper.strip.edgeInset;
  delete receipt.paper.strip.textGap;
  const restored = normalizeCustomReceipt(receipt);
  assert.equal(restored.paper.strip.edgeInset, 0);
  assert.equal(restored.paper.strip.textGap, 0);
  assert.equal(restored.paper.strip.enabled, true);
});

test("custom watermark positions round-trip and older documents retain the original origin", () => {
  const receipt = hpStyleCustomReceipt();
  delete receipt.paper.watermark.offsetY;
  assert.equal(normalizeCustomReceipt(receipt).paper.watermark.offsetY, 0);
  for (const offsetY of [-30, -8, 0, 14, 30]) {
    receipt.paper.watermark.offsetY = offsetY;
    assert.equal(normalizeCustomReceipt(JSON.parse(JSON.stringify(receipt))).paper.watermark.offsetY, offsetY);
  }
});

test("paper history rejects unsafe images, invalid colors, sizes, and unsupported presets", () => {
  const paper = defaultCustomPaper();
  for (const watermark of [
    { ...paper.watermark, opacity: -1 }, { ...paper.watermark, opacity: 101 },
    { ...paper.watermark, size: Infinity }, { ...paper.watermark, gap: NaN },
    { ...paper.watermark, offsetY: -31 }, { ...paper.watermark, offsetY: 31 },
    { ...paper.watermark, offsetY: "10" }, { ...paper.watermark, offsetY: 0.5 },
    { ...paper.watermark, color: "url(https://example.com)" }, { ...paper.watermark, source: "other-bank" },
    { ...paper.watermark, image: { src: "https://example.com/logo.png", name: "logo", width: 10, height: 10 } },
    { ...paper.watermark, image: { src: "data:image/svg+xml;base64,YWJj", name: "logo", width: 10, height: 10 } },
    { ...paper.watermark, image: { src: "data:image/png;base64,YWJj", name: "logo", width: 601, height: 10 } },
  ]) assert.equal(normalizeCustomPaper({ ...paper, watermark }), null);
  for (const strip of [
    { ...paper.strip, width: 0 }, { ...paper.strip, background: "red" },
    { ...paper.strip, side: "top" }, { ...paper.strip, text: "x".repeat(161) },
    { ...paper.strip, edgeInset: -1 }, { ...paper.strip, edgeInset: 9 },
    { ...paper.strip, textGap: null }, { ...paper.strip, textGap: Infinity },
  ]) assert.equal(normalizeCustomPaper({ ...paper, strip }), null);
  assert.equal(normalizeCustomReceipt({ ...hpStyleCustomReceipt(), paper: null }), null);
});

test("all block types survive JSON serialization without losing literal text", () => {
  const receipt = emptyCustomReceipt();
  receipt.blocks = ["field", "text", "divider", "spacer", "logo"].map((type) => createCustomBlock(type, type));
  receipt.blocks[0] = { ...receipt.blocks[0], label: "A/B <tag>", value: "000.00\nNot Entered" };
  assert.deepEqual(normalizeCustomReceipt(JSON.parse(JSON.stringify(receipt))), receipt);
  assert.match(customReceiptSummary(receipt), /A\/B <tag>: 000\.00\nNot Entered/);
});

test("blank or hidden-only documents cannot be exported, and a loaded logo can be", () => {
  const receipt = emptyCustomReceipt();
  assert.equal(hasCustomContent(receipt, ""), false);
  receipt.blocks = [createCustomBlock("spacer", "1"), createCustomBlock("divider", "2"), createCustomBlock("logo", "3")];
  assert.equal(hasCustomContent(receipt, ""), false);
  assert.equal(hasCustomContent(receipt, "data:image/png;base64,test"), true);
  receipt.blocks.push({ ...createCustomBlock("text", "4"), text: "Hidden text", visible: false });
  assert.doesNotMatch(customReceiptSummary(receipt), /Hidden text/);
  receipt.blocks = [{ ...createCustomBlock("field", "5"), label: "", value: "000001" }];
  assert.equal(hasCustomContent(receipt, ""), true);
  assert.equal(customReceiptSummary(receipt), "000001");
});

test("duplicate labels and separators are allowed; IDs and row order remain stable", () => {
  const blocks = [
    { ...createCustomBlock("field", "a"), label: "Total", value: "0010.00" },
    { ...createCustomBlock("field", "b"), label: "Total", value: "0009.00", separator: "-" },
  ];
  const duplicated = duplicateCustomBlock(blocks, "a", "c");
  assert.deepEqual(duplicated.map((block) => block.id), ["a", "c", "b"]);
  assert.notEqual(duplicated[0], duplicated[1]);
  assert.deepEqual(moveCustomBlock(duplicated, "c", 1).map((block) => block.id), ["a", "b", "c"]);
  assert.deepEqual(blocks.map((block) => block.id), ["a", "b"]);
  assert.equal(moveCustomBlock(blocks, "a", -1), blocks);
  assert.throws(() => duplicateCustomBlock(blocks, "a", "a"));
  assert.throws(() => moveCustomBlock(blocks, "missing", 1));
});

test("malformed custom history is rejected instead of dropping blocks silently", () => {
  const valid = hpStyleCustomReceipt();
  for (const value of [
    null, [], {}, { ...valid, version: 2 }, { ...valid, paperWidth: "999" },
    { ...valid, blocks: "not an array" }, { ...valid, blocks: [{ type: "unknown", id: "a", visible: true }] },
    { ...valid, blocks: [valid.blocks[0], valid.blocks[0]] },
    { ...valid, blocks: [{ ...createCustomBlock("field", "a"), value: 12 }] },
    { ...valid, blocks: [{ ...createCustomBlock("field", "a"), separator: null }] },
    { ...valid, blocks: [{ ...createCustomBlock("text", "a"), align: "unrecognized" }] },
    { ...valid, blocks: [{ ...createCustomBlock("spacer", "a"), lines: -1 }] },
    { ...valid, blocks: [{ ...createCustomBlock("logo", "a"), width: Infinity }] },
  ]) {
    assert.equal(normalizeCustomReceipt(value), null);
  }
});

test("normalization creates independent blocks and does not impose a fixed row count", () => {
  const receipt = emptyCustomReceipt();
  receipt.blocks = Array.from({ length: 120 }, (_, index) => ({
    ...createCustomBlock("field", String(index)), label: `Custom ${index}`, value: "0001",
  }));
  const restored = normalizeCustomReceipt(receipt);
  assert.equal(restored.blocks.length, 120);
  assert.notEqual(restored.blocks[0], receipt.blocks[0]);
  restored.blocks[0].value = "Changed";
  assert.equal(receipt.blocks[0].value, "0001");
});
