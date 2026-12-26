// Input validation helpers with friendly beginner-readable error messages

// Checks that a phone number contains exactly 10 digits
export function validatePhone(phone: string): string | null {
  const cleaned = phone.replace(/\s+/g, '');
  if (!cleaned) return 'Please enter a 10-digit phone number.';
  if (!/^\d{10}$/.test(cleaned)) {
    return 'Phone number must be exactly 10 digits (numbers only).';
  }
  return null;
}

// Checks that discount is a valid number between 0 and 100
export function validateDiscount(discountRaw: string): string | null {
  if (discountRaw.trim() === '') return 'Enter a discount between 0 and 100.';
  const value = Number(discountRaw);
  if (Number.isNaN(value)) return 'Discount must be a number.';
  if (value < 0 || value > 100) {
    return 'Discount must be between 0% and 100%.';
  }
  return null;
}

// Checks that a payment amount is valid and does not exceed the total due
export function validatePaymentAmount(
  amountRaw: string,
  maxAmount: number,
  allowZero = false,
): string | null {
  if (amountRaw.trim() === '') return 'Enter a payment amount.';
  const value = Number(amountRaw);
  if (Number.isNaN(value)) return 'Payment amount must be a number.';
  if (value < 0) return 'Payment amount cannot be negative.';
  if (!allowZero && value === 0) return 'Enter an amount greater than ₹0.';
  if (value > maxAmount) {
    return `Amount cannot be more than ₹${Math.round(maxAmount).toLocaleString('en-IN')}.`;
  }
  return null;
}
