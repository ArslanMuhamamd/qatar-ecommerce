
export const DELIVERY_FEES_QAR = Object.freeze({
  Doha: 10,
  "Al Rayyan": 15,
  Lusail: 15,
  "Al Wakrah": 20,
  "Al Khor": 30,
  "The Pearl": 15,
  "West Bay": 10,
  Other: 30,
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
