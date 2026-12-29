export function transferOptions(env) {
  const supportsBankTransfer = env.MARSA_BANK_TRANSFER === "1";
  return {
    supportsBankTransfer,
    supportsGiftTransfer: supportsBankTransfer || env.MARSA_GIFT_TRANSFER === "1",
  };
}
