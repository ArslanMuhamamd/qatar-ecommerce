export function parseGift(input, method = "cod") {
  if (input == null) return undefined;
  if (typeof input !== "object" || Array.isArray(input) ||
      typeof input.recipient !== "string" || typeof input.phone !== "string" ||
      (input.message !== undefined && typeof input.message !== "string")) {
    throw new Error("Invalid gift details.");
  }
  const recipient = input.recipient.trim();
  const phone = input.phone.trim()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/[ ()-]/g, "")
    .replace(/^(?:\+|00)?974(?=\d{8}$)/, "");
  const message = (input.message || "").trim();
  if (!recipient || recipient.length > 100 || /[\r\n]/.test(recipient)) {
    throw new Error("Enter a gift recipient name of up to 100 characters.");
  }
  if (!/^\d{8}$/.test(phone)) throw new Error("Enter an eight-digit Qatar recipient phone number.");
  if (message.length > 250) throw new Error("The gift message must be at most 250 characters.");
  if (method === "cod" && input.acceptCOD !== true) throw new Error("Confirm that cash will be collected at delivery.");
  return { recipient, phone, message };
}
