
export const DELIVERY_FEES_QAR = Object.freeze({
  Doha: 0,
  "Al Rayyan": 0,
  Lusail: 0,
  "Al Wakrah": 0,
  "Al Khor": 0,
  "The Pearl": 0,
  "West Bay": 0,
  Other: 0,
});

export function getDeliveryFee(area) {
  if (
    typeof area !== "string" ||
    !Object.prototype.hasOwnProperty.call(
      DELIVERY_FEES_QAR,
      area
    )
  ) {
    return null;
  }

  return DELIVERY_FEES_QAR[area];
}
