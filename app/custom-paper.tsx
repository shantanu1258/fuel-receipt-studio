import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, Switch } from "@radix-ui/themes";
import type { CustomPaper, CustomReceipt, PaperImage } from "./custom-receipt";
import { EmblemPositionControl } from "./emblem-position-control";

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => reject(new Error("Artwork image took too long to load. Try uploading a PNG.")), 15_000);
    image.crossOrigin = "anonymous";
    image.onload = () => { window.clearTimeout(timer); resolve(image); };
    image.onerror = () => { window.clearTimeout(timer); reject(new Error("Artwork image could not be loaded. Try uploading a PNG.")); };
    image.src = source;
  });
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare receipt artwork.");
  return { canvas, context };
}

export type PaperArtwork = {
  ready: boolean;
  error: string;
  watermark: { src: string; width: number; height: number } | null;
  strip: { src: string; height: number } | null;
};

async function preparePaper(paper: CustomPaper, paperWidth: number, receiptLogo: string) {
  const pixelsPerMm = 8;
  const w = paper.watermark, s = paper.strip;
  const loadPreset = (name: string) => loadImage(new URL(name, document.baseURI).href);
  const [watermarkImage, stripImage] = await Promise.all([
    w.enabled && w.opacity > 0
      ? w.source === "shell" ? loadPreset("shell-paper-logo-color.png")
        : w.source === "receipt" ? (receiptLogo ? loadImage(receiptLogo) : Promise.reject(new Error("Add a receipt logo or choose another watermark source.")))
          : w.image ? loadImage(w.image.src) : Promise.reject(new Error("Upload a watermark image or turn background logos off."))
      : null,
    s.enabled && s.opacity > 0 && s.source !== "none"
      ? s.source === "hdfc" ? loadPreset("hdfc-bank-logo.png")
        : s.image ? loadImage(s.image.src) : Promise.reject(new Error("Upload a side-strip image, choose text only, or turn the strip off."))
      : null,
  ]);

  let watermark: PaperArtwork["watermark"] = null;
  if (watermarkImage) {
    const availableWidth = paperWidth - 6 - (s.enabled ? s.width + s.edgeInset + s.textGap : 0);
    const width = availableWidth * w.size / 100;
    const imageHeight = Math.min(width * watermarkImage.naturalHeight / watermarkImage.naturalWidth, width * 2);
    const height = imageHeight + w.gap;
    const { canvas, context } = makeCanvas(width * pixelsPerMm, height * pixelsPerMm);
    const drawWidth = Math.min(width, imageHeight * watermarkImage.naturalWidth / watermarkImage.naturalHeight);
    context.drawImage(watermarkImage, (width - drawWidth) * pixelsPerMm / 2, 0, drawWidth * pixelsPerMm, imageHeight * pixelsPerMm);
    if (w.mode === "tint") {
      context.globalCompositeOperation = "source-in";
      context.fillStyle = w.color;
      context.fillRect(0, 0, canvas.width, canvas.height);
    } else if (w.mode === "grayscale") {
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      for (let index = 0; index < pixels.data.length; index += 4) {
        const gray = Math.round(pixels.data[index] * 0.2126 + pixels.data[index + 1] * 0.7152 + pixels.data[index + 2] * 0.0722);
        pixels.data[index] = pixels.data[index + 1] = pixels.data[index + 2] = gray;
      }
      context.putImageData(pixels, 0, 0);
    }
    watermark = { src: canvas.toDataURL("image/png"), width, height };
  }

  let strip: PaperArtwork["strip"] = null;
  if (s.enabled && s.opacity > 0) {
    if (!stripImage && !s.text.trim()) throw new Error("Add side-strip text or choose a logo.");
    const thickness = s.width * pixelsPerMm;
    const inset = thickness * 0.14;
    const fontSize = thickness * 0.4;
    const measurement = makeCanvas(1, 1).context;
    measurement.font = `${fontSize}px Arial, sans-serif`;
    const text = s.text.replace(/\s+/g, " ").trim();
    const textWidth = text ? measurement.measureText(text).width : 0;
    const logoHeight = thickness - inset * 2;
    const logoWidth = stripImage ? Math.min(logoHeight * stripImage.naturalWidth / stripImage.naturalHeight, thickness * 7) : 0;
    const length = Math.ceil(Math.max(thickness * 4, logoWidth + textWidth + inset * 4));
    const { canvas, context } = makeCanvas(thickness, length);
    context.fillStyle = s.background;
    context.fillRect(0, 0, thickness, length);
    context.translate(0, length);
    context.rotate(-Math.PI / 2);
    let x = inset;
    if (stripImage) {
      const fittedHeight = Math.min(logoHeight, logoWidth * stripImage.naturalHeight / stripImage.naturalWidth);
      context.drawImage(stripImage, x, (thickness - fittedHeight) / 2, logoWidth, fittedHeight);
      x += logoWidth + inset;
    }
    context.font = `${fontSize}px Arial, sans-serif`;
    context.fillStyle = s.color;
    context.textBaseline = "middle";
    context.fillText(text, x, thickness / 2);
    strip = { src: canvas.toDataURL("image/png"), height: length / pixelsPerMm };
  }
  return { watermark, strip };
}

export function useCustomPaper(receipt: CustomReceipt, receiptLogo: string, active: boolean): PaperArtwork {
  const key = useMemo(() => JSON.stringify({
    paper: receipt.paper, width: receipt.paperWidth,
    receiptLogo: receipt.paper.watermark.source === "receipt" ? receiptLogo : "",
    active,
  }), [receipt.paper, receipt.paperWidth, receiptLogo, active]);
  const [result, setResult] = useState<PaperArtwork & { key: string }>({
    key: "", ready: false, error: "", watermark: null, strip: null,
  });
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    preparePaper(receipt.paper, Number(receipt.paperWidth), receiptLogo)
      .then((artwork) => {
        if (!cancelled) setResult({ ...artwork, key, ready: true, error: "" });
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({
          key, ready: false, watermark: null, strip: null,
          error: error instanceof Error ? error.message : "Receipt artwork could not be prepared. Try uploading a PNG.",
        });
      });
    return () => { cancelled = true; };
  }, [key, active, receipt.paper, receipt.paperWidth, receiptLogo]);
  if (!active) return { ready: true, error: "", watermark: null, strip: null };
  return result.key === key ? result : { ready: false, error: "", watermark: null, strip: null };
}

export function CustomPaperControls({ paper, onChange, error }: {
  paper: CustomPaper; onChange: (paper: CustomPaper) => void; error: string;
}) {
  const w = paper.watermark, s = paper.strip;
  const setWatermark = (watermark: CustomPaper["watermark"]) => onChange({ ...paper, watermark });
  const setStrip = (strip: CustomPaper["strip"]) => onChange({ ...paper, strip });
  return (
    <section className="custom-paper-settings" aria-label="Paper branding">
      <div className="paper-section-heading"><h3>Paper branding</h3><Badge variant="soft" color={w.enabled || s.enabled ? "violet" : "gray"}>{w.enabled || s.enabled ? "On" : "Optional"}</Badge></div>
      <div className="custom-paper-controls">
        <label className="receipt-visibility-toggle">
          <Switch aria-label="Side strip" checked={s.enabled} onCheckedChange={(enabled) => setStrip({ ...s, enabled })} />
          <span>Side strip</span>
        </label>
        {s.enabled && <div className="field-grid two">
          <label className="field"><span>Strip artwork</span>
            <select value={s.source} onChange={(event) => setStrip({ ...s, source: event.target.value === "hdfc" ? "hdfc" : event.target.value === "upload" ? "upload" : "none" })}>
              <option value="hdfc">HDFC Bank wordmark</option><option value="upload">Custom upload</option><option value="none">Text only</option>
            </select>
          </label>
          <label className="field"><span>Strip side</span>
            <select value={s.side} onChange={(event) => setStrip({ ...s, side: event.target.value === "left" ? "left" : "right" })}><option value="right">Right</option><option value="left">Left</option></select>
          </label>
          {s.source === "upload" && <PaperImageUpload label="Side-strip image" image={s.image} onChange={(image) => setStrip({ ...s, image })} />}
          <label className="field field-span-two"><span>Strip message (optional, up to 160 characters)</span>
            <input maxLength={160} value={s.text} onChange={(event) => setStrip({ ...s, text: event.target.value })} placeholder="e.g. Thank you for visiting" />
          </label>
          <RangeField label="Strip width" suffix="mm" value={s.width} min={3} max={12} onChange={(width) => setStrip({ ...s, width })} />
          <RangeField label="Strip opacity" suffix="%" value={s.opacity} min={0} max={100} onChange={(opacity) => setStrip({ ...s, opacity })} />
          <RangeField label="Paper-edge inset" suffix="mm" value={s.edgeInset} min={0} max={8} onChange={(edgeInset) => setStrip({ ...s, edgeInset })} />
          <RangeField label="Extra text gap" suffix="mm" value={s.textGap} min={0} max={8} onChange={(textGap) => setStrip({ ...s, textGap })} />
          <ColorField label="Strip text color" value={s.color} onChange={(color) => setStrip({ ...s, color })} />
          <ColorField label="Strip background" value={s.background} onChange={(background) => setStrip({ ...s, background })} />
          <p className="logo-help field-span-two">The HDFC starter is a layout option, not a verified transcription of the cropped photo or a bank endorsement. Uploaded artwork keeps its colors.</p>
        </div>}
        <label className="receipt-visibility-toggle">
          <Switch aria-label="Background logos" checked={w.enabled} onCheckedChange={(enabled) => setWatermark({ ...w, enabled })} />
          <span>Background logos</span>
        </label>
        {w.enabled && <div className="field-grid two">
          <label className="field"><span>Watermark source</span>
            <select value={w.source} onChange={(event) => setWatermark({ ...w, source: event.target.value === "shell" ? "shell" : event.target.value === "receipt" ? "receipt" : "upload" })}>
              <option value="shell">Shell emblem</option><option value="receipt">Use receipt logo</option><option value="upload">Custom upload</option>
            </select>
          </label>
          <label className="field"><span>Watermark colors</span>
            <select value={w.mode} onChange={(event) => setWatermark({ ...w, mode: event.target.value === "original" ? "original" : event.target.value === "grayscale" ? "grayscale" : "tint" })}>
              <option value="original">Original colors</option><option value="grayscale">Black and white</option><option value="tint">Single-color tint</option>
            </select>
          </label>
          {w.source === "upload" && <PaperImageUpload label="Watermark image" image={w.image} onChange={(image) => setWatermark({ ...w, image })} />}
          {w.mode === "tint" && <ColorField label="Watermark tint" value={w.color} onChange={(color) => setWatermark({ ...w, color })} />}
          <RangeField label="Watermark opacity" suffix="%" value={w.opacity} min={0} max={100} onChange={(opacity) => setWatermark({ ...w, opacity })} />
          <RangeField label="Watermark size" suffix="%" value={w.size} min={10} max={65} onChange={(size) => setWatermark({ ...w, size })} />
          <RangeField label="Watermark gap" suffix="mm" value={w.gap} min={0} max={60} onChange={(gap) => setWatermark({ ...w, gap })} />
          <EmblemPositionControl value={w.offsetY} onChange={(offsetY) => setWatermark({ ...w, offsetY })} />
          <p className="logo-help field-span-two">Transparent PNGs work best. Tint recolors all opaque pixels, including an opaque white background. These marks stay behind the receipt text.</p>
        </div>}
        {error && <p className="logo-error" role="alert">{error}</p>}
      </div>
    </section>
  );
}

function RangeField({ label, suffix, value, min, max, onChange }: {
  label: string; suffix: string; value: number; min: number; max: number; onChange: (value: number) => void;
}) {
  return <label className="field"><span>{label} ({value}{suffix})</span><input aria-label={label} type="range" min={min} max={max} step="1" value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>;
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="field"><span>{label}</span><input type="color" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function PaperImageUpload({ label, image, onChange }: {
  label: string; image: PaperImage | null; onChange: (image: PaperImage | null) => void;
}) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef(0);
  const callback = useRef(onChange);
  useEffect(() => { callback.current = onChange; }, [onChange]);
  useEffect(() => () => { request.current += 1; }, []);

  async function upload(file: File) {
    const id = ++request.current;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError("Choose a PNG, JPEG or WebP no larger than 2 MB.");
      setLoading(false);
      return;
    }
    setLoading(true);
    const url = URL.createObjectURL(file);
    try {
      const decoded = await loadImage(url);
      const ratio = Math.min(1, 600 / Math.max(decoded.naturalWidth, decoded.naturalHeight));
      const { canvas, context } = makeCanvas(decoded.naturalWidth * ratio, decoded.naturalHeight * ratio);
      context.drawImage(decoded, 0, 0, canvas.width, canvas.height);
      const src = canvas.toDataURL("image/png");
      if (src.length > 3 * 1024 * 1024) throw new Error("This image is too large to save. Try a smaller PNG.");
      if (id === request.current) callback.current({ src, name: file.name, width: canvas.width, height: canvas.height });
    } catch (error: unknown) {
      if (id === request.current) setError(error instanceof Error ? error.message : "That artwork could not be read.");
    } finally {
      URL.revokeObjectURL(url);
      if (id === request.current) setLoading(false);
    }
  }

  return <div className="field-span-two custom-paper-upload">
    <label className="field"><span>{label}</span>
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void upload(file); }} />
    </label>
    <small>{loading ? "Preparing image..." : image ? image.name : "PNG, JPEG or WebP; max 2 MB. Stored only in this browser."}</small>
    {image && <Button size="1" variant="soft" color="gray" type="button" onClick={() => { request.current += 1; setLoading(false); setError(""); onChange(null); }}>Remove image</Button>}
    {error && <p className="logo-error" role="alert">{error}</p>}
  </div>;
}
