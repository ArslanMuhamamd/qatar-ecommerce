export const occasionIds = [
  "birthday","anniversary","wedding","newborn","graduation",
  "love","congratulations","ramadan-eid","christmas","diwali","just-because",
];

export function validOccasions(ids, allowed = occasionIds) {
  return Array.isArray(ids) && ids.length <= allowed.length &&
    ids.every(id => allowed.includes(id)) && new Set(ids).size === ids.length;
}

// Used only when booting the isolated occasion test database.
export function sampleOccasions(product) {
  if (product.occasions !== undefined) return product;
  const samples = {
    toys: ["birthday","newborn","christmas","just-because"],
    flowers: ["anniversary","wedding","love","congratulations","diwali"],
    beauty: ["birthday","graduation","ramadan-eid","diwali"],
    perfumes: ["anniversary","graduation","ramadan-eid","christmas"],
  };
  return { ...product, occasions: samples[product.category] || [] };
}
