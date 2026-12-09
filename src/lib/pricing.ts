/**
 * Locked subscription prices (Sabbir, 2026-12-08): first month free,
 * then Single doctor ৳499/mo and Multiple doctor ৳999/mo, with 10%
 * off the 6-month package and 20% off the 1-year package. The admin
 * panel's payment form and the landing page both price from here.
 */
export interface PackageOption {
  key: string;
  plan: "SINGLE" | "MULTI";
  months: number;
  price: number;
  label: string;
}

export const PACKAGES: PackageOption[] = [
  { key: "SINGLE_1M", plan: "SINGLE", months: 1, price: 499, label: "Single Doctor — ১ মাস (৳৪৯৯)" },
  { key: "SINGLE_6M", plan: "SINGLE", months: 6, price: 2695, label: "Single Doctor — ৬ মাস (৳২,৬৯৫)" },
  { key: "SINGLE_1Y", plan: "SINGLE", months: 12, price: 4790, label: "Single Doctor — ১ বছর (৳৪,৭৯০)" },
  { key: "MULTI_1M", plan: "MULTI", months: 1, price: 999, label: "Multiple Doctor — ১ মাস (৳৯৯৯)" },
  { key: "MULTI_6M", plan: "MULTI", months: 6, price: 5395, label: "Multiple Doctor — ৬ মাস (৳৫,৩৯৫)" },
  { key: "MULTI_1Y", plan: "MULTI", months: 12, price: 9590, label: "Multiple Doctor — ১ বছর (৳৯,৫৯০)" },
];

export function findPackage(key: string): PackageOption | null {
  return PACKAGES.find((p) => p.key === key) ?? null;
}

export const PAYMENT_METHODS = ["bKash", "Nagad", "Cash", "Bank", "Other"] as const;

/**
 * The ONE number every chamber pays to (GasHisab-style manual
 * payment): bKash, Nagad and Rocket all reach this same number.
 * Owners send money here, then submit a payment claim with the
 * transaction id (see the PaymentClaim model).
 */
export const PAYMENT_NUMBER = "01608941748";

/** Methods an Owner can claim to have paid with (mobile money only). */
export const CLAIM_METHODS = ["bKash", "Nagad", "Rocket"] as const;
