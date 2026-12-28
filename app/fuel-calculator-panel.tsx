import { useState } from "react";
import { Badge, Button, Card, Flex, Text, TextField } from "@radix-ui/themes";
import { calculateFuelQuantity } from "./fuel-calculator";
import { createCustomBlock, type CustomBlock } from "./custom-receipt";

export function FuelCalculator({ blocks, onChange, createId }: {
  blocks: CustomBlock[]; onChange: (blocks: CustomBlock[]) => void; createId: () => string;
}) {
  const [price, setPrice] = useState("");
  const [total, setTotal] = useState("");
  const [target, setTarget] = useState("new");
  const [message, setMessage] = useState("");
  const result = calculateFuelQuantity(price, total);
  const fields = blocks.filter((block) => block.type === "field");
  const targetExists = target === "new" || fields.some((block) => block.id === target);
  const canApply = result.ok && targetExists;

  function applyQuantity() {
    if (!result.ok) { setMessage(result.error); return; }
    if (!targetExists) { setMessage("That row was removed. Choose another destination."); return; }
    if (target === "new") {
      const block = createCustomBlock("field", createId());
      if (block.type === "field") onChange([...blocks, { ...block, label: "Volume(L)", value: result.formatted }]);
      setMessage("Added a Volume(L) row. Other values were not changed.");
    } else {
      onChange(blocks.map((block) => block.id === target && block.type === "field" ? { ...block, value: result.formatted } : block));
      setMessage("Updated the selected value. Other values were not changed.");
    }
  }

  async function copyQuantity() {
    if (!result.ok) { setMessage(result.error); return; }
    try {
      await navigator.clipboard.writeText(result.formatted);
      setMessage("Quantity copied.");
    } catch {
      setMessage("Copy is unavailable in this browser. You can still apply the quantity to a row.");
    }
  }

  return (
    <Card className="fuel-calculator">
      <Flex justify="between" align="center" gap="3" mb="3">
        <Text weight="bold" size="3">Fuel calculator</Text>
        <Badge variant="soft" color="gray">Litres</Badge>
      </Flex>
      <Text as="p" size="2" color="gray" mb="4">Calculate litres from price and total. Only Apply quantity changes the receipt.</Text>
      <div className="calculator-inputs">
        <label>
          <Text as="span" size="2" weight="medium">Price per litre</Text>
          <TextField.Root aria-label="Calculator price per litre" inputMode="decimal" placeholder="e.g. 110.89" value={price} onChange={(event) => { setPrice(event.target.value); setMessage(""); }}>
            <TextField.Slot>Rs.</TextField.Slot>
          </TextField.Root>
        </label>
        <label>
          <Text as="span" size="2" weight="medium">Total amount</Text>
          <TextField.Root aria-label="Calculator total amount" inputMode="decimal" placeholder="e.g. 3824.60" value={total} onChange={(event) => { setTotal(event.target.value); setMessage(""); }}>
            <TextField.Slot>Rs.</TextField.Slot>
          </TextField.Root>
        </label>
      </div>
      <div className="calculator-result" aria-live="polite">
        <span>Quantity · total / price per litre</span>
        <output>{result.ok ? `${result.formatted} L` : "-- L"}</output>
        <small>Rounded to 2 decimal places</small>
      </div>
      {!result.ok && (price || total) && <p className="logo-error" role="alert">{result.error}</p>}
      <label className="field">
        <span>Apply quantity to</span>
        <select value={target} onChange={(event) => { setTarget(event.target.value); setMessage(""); }}>
          <option value="new">Add a new Volume(L) row</option>
          {fields.map((block, index) => <option key={block.id} value={block.id}>{index + 1}. {block.label || "(Unlabelled row)"}</option>)}
        </select>
      </label>
      {!targetExists && <p className="logo-error" role="alert">That row was removed. Choose another destination.</p>}
      <Flex gap="2" wrap="wrap" mt="4">
        <Button type="button" disabled={!canApply} onClick={applyQuantity}>Apply quantity</Button>
        <Button type="button" variant="soft" disabled={!result.ok} onClick={copyQuantity}>Copy quantity</Button>
      </Flex>
      <p className="calculator-status" role="status">{message}</p>
    </Card>
  );
}
