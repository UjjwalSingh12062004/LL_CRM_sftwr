// Formatting helpers for Indian Rupees, numbers, and dates

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

// Formats a number as Indian Rupee, e.g. 125000 -> "₹1,25,000"
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  if (safe < 0) {
    return `-₹${inrFormatter.format(Math.abs(safe))}`;
  }
  return `₹${inrFormatter.format(safe)}`;
}

// Formats a phone number nicely while keeping digits clear: 90000 00001
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

// Returns YYYY-MM-DD in local time offset by `daysOffset` from today
export function toDateInputValue(daysOffset = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Returns an ISO timestamp offset by days/hours from now (used for sample data)
export function isoDaysAgo(daysAgo: number, hour = 11, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

// Formats date as "26 Dec 2026"
export function formatDate(dateValue: string): string {
  const d = dateValue.length === 10 ? new Date(`${dateValue}T00:00:00`) : new Date(dateValue);
  if (Number.isNaN(d.getTime())) return dateValue;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Formats date + time as "26 Dec, 11:30 am"
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

// Checks if two dates share the same calendar day (local)
export function isSameDay(isoOrDate: string, target: Date): boolean {
  const d = new Date(isoOrDate);
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
}

// Returns number of days from start of today to dueDate (negative means overdue)
export function daysUntilDue(dueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  due.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getShortDayLabel(date: Date): string {
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
