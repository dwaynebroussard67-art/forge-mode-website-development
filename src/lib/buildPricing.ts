/** Add-ons never alter the purchased page package. The API revalidates prices. */
export function featureAddOnTotal(features: readonly { price: number }[]): number {
  return features.reduce((total, feature) => total + feature.price, 0);
}
