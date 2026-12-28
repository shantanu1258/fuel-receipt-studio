import { Button } from "@radix-ui/themes";

export function EmblemPositionControl({ value = 0, onChange, disabled = false }: {
  value: number; onChange: (value: number) => void; disabled?: boolean;
}) {
  return (
    <div className="emblem-position field-span-two">
      <label className="field">
        <span>Emblem vertical offset ({value > 0 ? "+" : ""}{value} mm)</span>
        <input
          aria-label="Emblem vertical offset"
          type="range"
          min="-30"
          max="30"
          step="1"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </label>
      <Button type="button" size="1" variant="soft" color="gray" disabled={disabled || value === 0} onClick={() => onChange(0)}>
        Reset position
      </Button>
      <p className="logo-help">Negative moves up; positive moves down. Zero keeps the original placement.</p>
    </div>
  );
}
