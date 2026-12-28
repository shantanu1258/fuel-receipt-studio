import { useRef } from "react";
import { Badge, Button, Switch, Tabs } from "@radix-ui/themes";
import { FuelCalculator } from "./fuel-calculator-panel";
import { CustomPaperControls, type PaperArtwork } from "./custom-paper";
import {
  createCustomBlock, customBlockNames, duplicateCustomBlock, moveCustomBlock,
  type BlockAlignment, type CustomBlock, type CustomReceipt,
} from "./custom-receipt";

type Props = {
  receipt: CustomReceipt;
  onChange: (receipt: CustomReceipt) => void;
  onLoadExample: () => void;
  createId: () => string;
  artworkError: string;
};

export function CustomReceiptEditor({ receipt, onChange, onLoadExample, createId, artworkError }: Props) {
  const lastAddedId = useRef<string | null>(null);
  const setBlocks = (blocks: CustomBlock[]) => onChange({ ...receipt, blocks });
  const updateBlock = (block: CustomBlock) =>
    setBlocks(receipt.blocks.map((entry) => entry.id === block.id ? block : entry));

  function addBlock(type: CustomBlock["type"]) {
    const id = createId();
    lastAddedId.current = id;
    setBlocks([...receipt.blocks, createCustomBlock(type, id)]);
  }

  return (
    <fieldset className="form-section custom-editor">
      <legend>Custom receipt v2</legend>
      <p className="custom-intro">
        Labels and values print as entered, including leading zeros and blanks.
      </p>
      <div className="field-grid two">
        <label className="field">
          <span>Receipt name (history / filename only)</span>
          <input value={receipt.name} onChange={(event) => onChange({ ...receipt, name: event.target.value })} placeholder="e.g. December fuel bill" />
        </label>
        <label className="field">
          <span>Custom paper width</span>
          <select value={receipt.paperWidth} onChange={(event) => onChange({ ...receipt, paperWidth: event.target.value === "58" ? "58" : "80" })}>
            <option value="80">80 mm</option>
            <option value="58">58 mm</option>
          </select>
        </label>
      </div>
      <Button type="button" variant="soft" color="gray" className="custom-example" onClick={onLoadExample}>
        Load HP-style example
      </Button>
      <p className="logo-help">The example follows the photo&apos;s structure with demo identifiers. Add your own logo below.</p>

      <Tabs.Root defaultValue="blocks" className="custom-tool-tabs">
        <Tabs.List aria-label="Custom receipt tools">
          <Tabs.Trigger value="blocks">Blocks <Badge size="1" variant="soft" color="gray">{receipt.blocks.length}</Badge></Tabs.Trigger>
          <Tabs.Trigger value="paper">Paper</Tabs.Trigger>
          <Tabs.Trigger value="calculator">Calculator</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="paper" forceMount>
          <CustomPaperControls paper={receipt.paper} onChange={(paper) => onChange({ ...receipt, paper })} error={artworkError} />
        </Tabs.Content>
        <Tabs.Content value="calculator" forceMount>
          <FuelCalculator blocks={receipt.blocks} onChange={setBlocks} createId={createId} />
        </Tabs.Content>
        <Tabs.Content value="blocks" forceMount>
      <ol className="custom-block-list">
        {receipt.blocks.map((block, index) => (
          <li key={block.id} className="custom-block-card" data-block-id={block.id} data-visible={block.visible}>
            <div className="custom-block-heading">
              <strong
                tabIndex={-1}
                ref={(element) => {
                  if (element && lastAddedId.current === block.id) {
                    lastAddedId.current = null;
                    element.focus();
                  }
                }}
              >
                {index + 1}. {customBlockNames[block.type]}
              </strong>
              <label className="receipt-visibility-toggle">
                <Switch size="1" aria-label={`Show block ${index + 1}`} checked={block.visible} onCheckedChange={(visible) => updateBlock({ ...block, visible })} />
                <span>Show</span>
              </label>
            </div>
            {block.type === "field" && (
              <>
              <div className="field-grid two">
                <label className="field"><span>Label</span><textarea rows={1} value={block.label} onChange={(event) => updateBlock({ ...block, label: event.target.value })} placeholder="e.g. Local ID" /></label>
                <label className="field"><span>Value</span><textarea rows={1} value={block.value} onChange={(event) => updateBlock({ ...block, value: event.target.value })} placeholder="e.g. 00010679" /></label>
              </div>
              <details className="custom-block-format"><summary>Style</summary><div className="field-grid two">
                <label className="field">
                  <span>Row layout</span>
                  <select value={block.layout} onChange={(event) => updateBlock({ ...block, layout: event.target.value === "inline" ? "inline" : "columns" })}>
                    <option value="columns">Aligned columns</option><option value="inline">Label then value</option>
                  </select>
                </label>
                <label className="field">
                  <span>Separator</span>
                  <select value={block.separator} onChange={(event) => updateBlock({ ...block, separator: event.target.value === ":" ? ":" : event.target.value === "-" ? "-" : "" })}>
                    <option value=":">Colon (:)</option><option value="-">Dash (-)</option><option value="">None</option>
                  </select>
                </label>
                <BoldToggle checked={block.bold} onChange={(bold) => updateBlock({ ...block, bold })} />
              </div>
              </details>
              </>
            )}
            {block.type === "text" && (
              <>
                <label className="field"><span>Text</span><textarea rows={block.text.includes("\n") ? 2 : 1} value={block.text} onChange={(event) => updateBlock({ ...block, text: event.target.value })} placeholder="e.g. Thank you for visiting" /></label>
              <details className="custom-block-format"><summary>Style</summary><div className="field-grid two">
                <AlignmentField value={block.align} onChange={(align) => updateBlock({ ...block, align })} />
                <label className="field">
                  <span>Text size</span>
                  <select value={block.size} onChange={(event) => updateBlock({ ...block, size: event.target.value === "heading" ? "heading" : "normal" })}>
                    <option value="normal">Normal</option><option value="heading">Heading</option>
                  </select>
                </label>
                <BoldToggle checked={block.bold} onChange={(bold) => updateBlock({ ...block, bold })} />
              </div>
              </details>
              </>
            )}
            {block.type === "divider" && (
              <label className="field">
                <span>Divider style</span>
                <select value={block.style} onChange={(event) => updateBlock({ ...block, style: event.target.value === "solid" ? "solid" : event.target.value === "stars" ? "stars" : "dashed" })}>
                  <option value="dashed">Dashed line</option><option value="solid">Solid line</option><option value="stars">Asterisks</option>
                </select>
              </label>
            )}
            {block.type === "spacer" && (
              <label className="field">
                <span>Blank lines</span>
                <select value={block.lines} onChange={(event) => updateBlock({ ...block, lines: Number(event.target.value) })}>
                  {[1, 2, 3, 4, 5, 6].map((lines) => <option key={lines} value={lines}>{lines}</option>)}
                </select>
              </label>
            )}
            {block.type === "logo" && (
              <>
                <div className="field-grid two">
                  <AlignmentField value={block.align} onChange={(align) => updateBlock({ ...block, align })} />
                  <label className="field">
                    <span>Logo width ({block.width}%)</span>
                    <input type="range" min="10" max="100" step="1" value={block.width} onChange={(event) => updateBlock({ ...block, width: Number(event.target.value) })} />
                  </label>
                </div>
                <p className="logo-help">Uses the shared receipt logo uploaded below. No image is printed until one is selected.</p>
              </>
            )}
            <div className="custom-block-actions" aria-label={`Actions for block ${index + 1}`}>
              <Button size="1" variant="soft" color="gray" type="button" disabled={index === 0} onClick={() => setBlocks(moveCustomBlock(receipt.blocks, block.id, -1))} aria-label={`Move block ${index + 1} up`}>Up</Button>
              <Button size="1" variant="soft" color="gray" type="button" disabled={index === receipt.blocks.length - 1} onClick={() => setBlocks(moveCustomBlock(receipt.blocks, block.id, 1))} aria-label={`Move block ${index + 1} down`}>Down</Button>
              <Button size="1" variant="soft" color="gray" type="button" onClick={() => setBlocks(duplicateCustomBlock(receipt.blocks, block.id, createId()))} aria-label={`Duplicate block ${index + 1}`}>Duplicate</Button>
              <Button size="1" variant="soft" color="red" type="button" onClick={() => setBlocks(receipt.blocks.filter((entry) => entry.id !== block.id))} aria-label={`Delete block ${index + 1}`}>Delete</Button>
            </div>
          </li>
        ))}
      </ol>
      {!receipt.blocks.length && <p className="custom-intro">Start with a blank receipt: add your first block below, or load the example.</p>}
      <div className="custom-add-blocks" aria-label="Add receipt block">
        <Button size="2" type="button" onClick={() => addBlock("field")}>+ Label + value</Button>
        <Button size="2" variant="soft" type="button" onClick={() => addBlock("text")}>+ Text</Button>
        <Button size="2" variant="soft" type="button" onClick={() => addBlock("divider")}>+ Divider</Button>
        <Button size="2" variant="soft" type="button" onClick={() => addBlock("spacer")}>+ Space</Button>
        <Button size="2" variant="soft" type="button" onClick={() => addBlock("logo")}>+ Logo</Button>
      </div>
        </Tabs.Content>
      </Tabs.Root>
    </fieldset>
  );
}

function AlignmentField({ value, onChange }: { value: BlockAlignment; onChange: (value: BlockAlignment) => void }) {
  return (
    <label className="field">
      <span>Alignment</span>
      <select value={value} onChange={(event) => onChange(event.target.value === "center" ? "center" : event.target.value === "right" ? "right" : "left")}>
        <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
      </select>
    </label>
  );
}

function BoldToggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="receipt-visibility-toggle"><Switch size="1" aria-label="Bold" checked={checked} onCheckedChange={onChange} /><span>Bold</span></label>;
}

export function CustomReceiptPreview({ receipt, logoSource, onLogoLoad, onLogoError, artwork }: {
  receipt: CustomReceipt; logoSource: string; onLogoLoad: () => void; onLogoError: () => void; artwork: PaperArtwork;
}) {
  const strip = receipt.paper.strip;
  const basePadding = Number(receipt.paperWidth) * 0.038;
  const reservedWidth = strip.width + strip.edgeInset + strip.textGap;
  const leftInset = strip.enabled && strip.side === "left" ? reservedWidth : 0;
  const rightInset = strip.enabled && strip.side === "right" ? reservedWidth : 0;
  return (
    <article id="receipt" className="legacy-template custom-receipt" aria-label="Generated fuel receipt preview" data-artwork-ready={artwork.ready}
      style={{ width: `${receipt.paperWidth}mm`, fontSize: `${Number(receipt.paperWidth) * 0.205}px`,
        paddingLeft: `${basePadding + leftInset}mm`, paddingRight: `${basePadding + rightInset}mm` }}>
      {artwork.watermark && (
        <div className="custom-paper-watermarks" aria-hidden="true" style={{
          left: `${leftInset}mm`, right: `${rightInset}mm`, opacity: receipt.paper.watermark.opacity / 100,
          backgroundImage: `url("${artwork.watermark.src}")`,
          backgroundSize: `${artwork.watermark.width}mm ${artwork.watermark.height}mm`,
          backgroundPosition: `center ${receipt.paper.watermark.offsetY ?? 0}mm`,
        }} />
      )}
      {artwork.strip && (
        <div className="custom-paper-strip" aria-hidden="true" style={{
          [strip.side]: `${strip.edgeInset}mm`, width: `${strip.width}mm`, opacity: strip.opacity / 100,
          backgroundImage: `url("${artwork.strip.src}")`, backgroundSize: `100% ${artwork.strip.height}mm`,
        }} />
      )}
      <div className="custom-receipt-content">
      {receipt.blocks.filter((block) => block.visible).map((block) => {
        switch (block.type) {
          case "field":
            if (!block.label && !block.value) return null;
            return (
              <div key={block.id} className={`custom-receipt-field custom-field-${block.layout}`} data-block-id={block.id} style={{ fontWeight: block.bold ? 700 : 400 }}>
                {block.label && <><span>{block.label}</span><span className="custom-field-separator">{block.separator}{block.layout === "inline" && block.value ? " " : ""}</span></>}
                <span className={block.label ? "custom-field-value" : "custom-field-only-value"}>{block.value}</span>
              </div>
            );
          case "text":
            return <p key={block.id} data-block-id={block.id} data-size={block.size} style={{ textAlign: block.align, fontWeight: block.bold ? 700 : 400 }}>{block.text}</p>;
          case "divider":
            return <div key={block.id} data-block-id={block.id} className={`custom-divider custom-divider-${block.style}`} aria-hidden="true">{block.style === "stars" ? "*".repeat(60) : null}</div>;
          case "spacer":
            return <div key={block.id} data-block-id={block.id} style={{ height: `${block.lines * 1.25}em` }} aria-hidden="true" />;
          case "logo":
            if (!logoSource) return null;
            return (
              <div key={block.id} data-block-id={block.id} className="custom-receipt-logo" style={{ textAlign: block.align }}>
                {/* User-provided local or remote logos cannot use Next image optimization. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoSource} alt="Station logo" style={{ width: `${block.width}%` }} onLoad={onLogoLoad} onError={onLogoError} referrerPolicy={logoSource.startsWith("data:") ? undefined : "no-referrer"} />
              </div>
            );
        }
      })}
      </div>
    </article>
  );
}
