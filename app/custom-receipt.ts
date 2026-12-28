type BlockBase = { id: string; visible: boolean };
export type BlockAlignment = "left" | "center" | "right";
export type CustomBlock = BlockBase & (
  | { type: "field"; label: string; value: string; separator: ":" | "-" | ""; layout: "columns" | "inline"; bold: boolean }
  | { type: "text"; text: string; align: BlockAlignment; size: "normal" | "heading"; bold: boolean }
  | { type: "divider"; style: "dashed" | "solid" | "stars" }
  | { type: "spacer"; lines: number }
  | { type: "logo"; align: BlockAlignment; width: number }
);

export type CustomReceipt = {
  version: 1;
  name: string;
  paperWidth: "58" | "80";
  blocks: CustomBlock[];
  paper: CustomPaper;
};

export type PaperImage = { src: string; name: string; width: number; height: number };
export type CustomPaper = {
  watermark: {
    enabled: boolean;
    source: "shell" | "receipt" | "upload";
    image: PaperImage | null;
    mode: "original" | "grayscale" | "tint";
    color: string;
    opacity: number;
    size: number;
    gap: number;
    offsetY: number;
  };
  strip: {
    enabled: boolean;
    source: "hdfc" | "upload" | "none";
    image: PaperImage | null;
    text: string;
    side: "left" | "right";
    width: number;
    edgeInset: number;
    textGap: number;
    opacity: number;
    color: string;
    background: string;
  };
};

export function defaultCustomPaper(): CustomPaper {
  return {
    watermark: { enabled: false, source: "shell", image: null, mode: "original", color: "#555555", opacity: 7, size: 32, gap: 16, offsetY: 0 },
    strip: { enabled: false, source: "hdfc", image: null, text: "", side: "right", width: 6, edgeInset: 0, textGap: 0, opacity: 55, color: "#ffffff", background: "#003b73" },
  };
}

export const customBlockNames = {
  field: "Label + value",
  text: "Text",
  divider: "Divider",
  spacer: "Space",
  logo: "Logo",
} as const;

export function createCustomBlock(type: CustomBlock["type"], id: string): CustomBlock {
  const base = { id, visible: true };
  switch (type) {
    case "field": return { ...base, type, label: "", value: "", separator: ":", layout: "columns", bold: false };
    case "text": return { ...base, type, text: "", align: "left", size: "normal", bold: false };
    case "divider": return { ...base, type, style: "dashed" };
    case "spacer": return { ...base, type, lines: 1 };
    case "logo": return { ...base, type, align: "center", width: 35 };
  }
}

export function emptyCustomReceipt(): CustomReceipt {
  return { version: 1, name: "", paperWidth: "80", blocks: [], paper: defaultCustomPaper() };
}

export function hpStyleCustomReceipt(): CustomReceipt {
  const blocks: CustomBlock[] = [];
  const id = () => `hp-demo-${blocks.length + 1}`;
  const text = (value: string, align: BlockAlignment = "left", size: "normal" | "heading" = "normal") =>
    blocks.push({ id: id(), visible: true, type: "text", text: value, align, size, bold: false });
  const field = (label: string, value: string, layout: "columns" | "inline" = "columns") =>
    blocks.push({ id: id(), visible: true, type: "field", label, value, separator: ":", layout, bold: false });
  const space = () => blocks.push({ id: id(), visible: true, type: "spacer", lines: 1 });

  blocks.push(createCustomBlock("logo", id()));
  text("Welcomes You", "center", "heading");
  text("AYUSHMAN FUELS\nDODDAKANELLI");
  space();
  field("Tel. No.", "0000000000", "inline");
  space();
  field("Inv.No", "HP-DEMO-001");
  field("Local ID", "00000000");
  field("FIP No.", "01");
  field("Nozzle No.", "03");
  field("Product", "Petrol");
  field("Density", "756.1 Kg/Cu.mt", "inline");
  field("Preset Type", "Non Preset", "inline");
  field("Rate(Rs/L)", "110.89");
  field("Volume(L)", "00034.49");
  field("Amount(Rs)", "03824.60");
  space();
  field("Atot", "00020621237.83", "inline");
  field("Vtot", "000000190773.97", "inline");
  field("LPM", "032", "inline");
  field("Vehicle No", "Not Entered", "inline");
  field("Mobile No", "Not Entered", "inline");
  space();
  text("Date: 20/12/26  Time: 19:17");
  space();
  field("CST No", "DEMO-TAX-NUMBER", "inline");
  field("LST No", "", "inline");
  field("VAT No", "", "inline");
  space();
  text("Thank You! Please Visit Again..");
  space();
  text("Printed on:\n20/12/26 19:17");
  return { version: 1, name: "HP-style demo", paperWidth: "80", blocks, paper: defaultCustomPaper() };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isAlignment(value: unknown): value is BlockAlignment {
  return value === "left" || value === "center" || value === "right";
}

function inRange(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= minimum && value <= maximum;
}

function isColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function parsePaperImage(value: unknown): PaperImage | null {
  if (!isRecord(value) || typeof value.src !== "string" || value.src.length > 3 * 1024 * 1024 ||
      !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value.src) || typeof value.name !== "string" ||
      !inRange(value.width, 1, 600) || !inRange(value.height, 1, 600)) return null;
  return { src: value.src, name: value.name, width: value.width, height: value.height };
}

export function normalizeCustomPaper(value: unknown): CustomPaper | null {
  if (value === undefined) return defaultCustomPaper();
  if (!isRecord(value) || !isRecord(value.watermark) || !isRecord(value.strip)) return null;
  const w = value.watermark, s = value.strip;
  const offsetY = w.offsetY === undefined ? 0 : w.offsetY;
  const edgeInset = s.edgeInset === undefined ? 0 : s.edgeInset;
  const textGap = s.textGap === undefined ? 0 : s.textGap;
  const watermarkImage = w.image === null ? null : parsePaperImage(w.image);
  const stripImage = s.image === null ? null : parsePaperImage(s.image);
  if ((w.image !== null && !watermarkImage) || (s.image !== null && !stripImage) ||
      typeof w.enabled !== "boolean" || (w.source !== "shell" && w.source !== "receipt" && w.source !== "upload") ||
      (w.mode !== "original" && w.mode !== "grayscale" && w.mode !== "tint") || !isColor(w.color) ||
      !inRange(w.opacity, 0, 100) || !inRange(w.size, 10, 65) || !inRange(w.gap, 0, 60) || !inRange(offsetY, -30, 30) ||
      typeof s.enabled !== "boolean" || (s.source !== "hdfc" && s.source !== "upload" && s.source !== "none") ||
      typeof s.text !== "string" || s.text.length > 160 || (s.side !== "left" && s.side !== "right") ||
      !inRange(s.width, 3, 12) || !inRange(edgeInset, 0, 8) || !inRange(textGap, 0, 8) ||
      !inRange(s.opacity, 0, 100) || !isColor(s.color) || !isColor(s.background)) return null;
  return {
    watermark: { enabled: w.enabled, source: w.source, image: watermarkImage, mode: w.mode, color: w.color, opacity: w.opacity, size: w.size, gap: w.gap, offsetY },
    strip: { enabled: s.enabled, source: s.source, image: stripImage, text: s.text, side: s.side, width: s.width, edgeInset, textGap, opacity: s.opacity, color: s.color, background: s.background },
  };
}

function parseBlock(value: unknown): CustomBlock | null {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id.trim() || typeof value.visible !== "boolean") return null;
  const base = { id: value.id, visible: value.visible };
  switch (value.type) {
    case "field":
      if (typeof value.label !== "string" || typeof value.value !== "string" || typeof value.bold !== "boolean" ||
          (value.separator !== ":" && value.separator !== "-" && value.separator !== "") ||
          (value.layout !== "columns" && value.layout !== "inline")) return null;
      return { ...base, type: "field", label: value.label, value: value.value, bold: value.bold,
        separator: value.separator, layout: value.layout };
    case "text":
      if (typeof value.text !== "string" || !isAlignment(value.align) || typeof value.bold !== "boolean" ||
          (value.size !== "normal" && value.size !== "heading")) return null;
      return { ...base, type: "text", text: value.text, align: value.align, size: value.size, bold: value.bold };
    case "divider":
      if (value.style !== "solid" && value.style !== "dashed" && value.style !== "stars") return null;
      return { ...base, type: "divider", style: value.style };
    case "spacer":
      if (typeof value.lines !== "number" || !Number.isInteger(value.lines) || value.lines < 1 || value.lines > 6) return null;
      return { ...base, type: "spacer", lines: value.lines };
    case "logo":
      if (!isAlignment(value.align) || typeof value.width !== "number" || !Number.isInteger(value.width) ||
          value.width < 10 || value.width > 100) return null;
      return { ...base, type: "logo", align: value.align, width: value.width };
    default: return null;
  }
}

export function normalizeCustomReceipt(value: unknown): CustomReceipt | null {
  if (!isRecord(value) || value.version !== 1 || typeof value.name !== "string" ||
      (value.paperWidth !== "58" && value.paperWidth !== "80") || !Array.isArray(value.blocks)) return null;
  const paper = normalizeCustomPaper(value.paper);
  if (!paper) return null;
  const blocks: CustomBlock[] = [];
  const ids = new Set<string>();
  for (const entry of value.blocks) {
    const block = parseBlock(entry);
    if (!block || ids.has(block.id)) return null;
    ids.add(block.id);
    blocks.push(block);
  }
  return { version: 1, name: value.name, paperWidth: value.paperWidth, blocks, paper };
}

export function moveCustomBlock(blocks: CustomBlock[], id: string, direction: -1 | 1) {
  const index = blocks.findIndex((block) => block.id === id);
  if (index === -1) throw new Error("Receipt block was not found");
  const target = index + direction;
  if (target < 0 || target >= blocks.length) return blocks;
  const next = [...blocks];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function duplicateCustomBlock(blocks: CustomBlock[], id: string, newId: string) {
  const index = blocks.findIndex((block) => block.id === id);
  if (index === -1 || !newId.trim() || blocks.some((block) => block.id === newId)) {
    throw new Error("Receipt block could not be duplicated");
  }
  const next = [...blocks];
  next.splice(index + 1, 0, { ...blocks[index], id: newId });
  return next;
}

export function hasCustomContent(receipt: CustomReceipt, logoSource: string) {
  return receipt.blocks.some((block) => block.visible && (
    (block.type === "text" && block.text.trim()) ||
    (block.type === "field" && (block.label.trim() || block.value.trim())) ||
    (block.type === "logo" && logoSource)
  ));
}

export function customReceiptSummary(receipt: CustomReceipt) {
  return receipt.blocks.filter((block) => block.visible).flatMap((block) => {
    switch (block.type) {
      case "field":
        if (!block.label && !block.value) return [];
        return [block.label ? `${block.label}${block.separator}${block.value ? ` ${block.value}` : ""}` : block.value];
      case "text": return [block.text];
      case "spacer": return Array.from({ length: block.lines }, () => "");
      case "divider": return [block.style === "stars" ? "*".repeat(32) : "-".repeat(32)];
      case "logo": return [];
    }
  }).join("\n");
}
