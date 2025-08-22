export const formatMWK = (value: number | string | null | undefined) => {
  const num = typeof value === 'string' ? Number(value) : (value ?? 0);
  try {
    return new Intl.NumberFormat('en-MW', { style: 'currency', currency: 'MWK', maximumFractionDigits: 0 }).format(num as number);
  } catch {
    // Fallback
    const n = Number(num) || 0;
    return `MWK ${n.toLocaleString()}`;
  }
};

export const formatMWKShort = (value: number | string | null | undefined) => {
  const num = typeof value === 'string' ? Number(value) : (value ?? 0);
  const n = Number(num) || 0;
  if (n >= 1_000_000) return `MWK ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `MWK ${(n / 1_000).toFixed(1)}K`;
  return formatMWK(n);
};
