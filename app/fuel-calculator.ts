export function calculateFuelQuantity(price: string, total: string) {
  function toPaise(value: string) {
    const text = value.trim();
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return null;
    const [whole, fraction = ""] = text.split(".");
    const paise = Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0"));
    return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
  }
  const pricePaise = toPaise(price);
  const totalPaise = toPaise(total);
  if (pricePaise === null || totalPaise === null) {
    return { ok: false as const, error: "Enter a positive price and total, with at most two decimal places." };
  }
  const quantity = totalPaise / pricePaise;
  // Round the integer money ratio, avoiding binary-float rounding ties.
  const hundred = BigInt(100), two = BigInt(2);
  const hundredths = (BigInt(totalPaise) * hundred * two + BigInt(pricePaise)) / (BigInt(pricePaise) * two);
  const formatted = `${hundredths / hundred}.${String(hundredths % hundred).padStart(2, "0")}`;
  return { ok: true as const, quantity, formatted };
}
