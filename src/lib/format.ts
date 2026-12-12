/** Persian/Jalali formatting helpers (UI only; DB stays UTC/ISO). */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** e.g. 1250000 -> "۱٬۲۵۰٬۰۰۰" */
export function formatPriceRials(value: number | string | null | undefined): string {
  if (value == null) return "";
  const n = Number(value);
  if (Number.isNaN(n)) return "";
  return toFaDigits(n.toLocaleString("en-US")).replace(/,/g, "٬");
}

export function formatToman(rials: number | string | null | undefined): string {
  if (rials == null) return "";
  const toman = Math.round(Number(rials) / 10);
  return `${formatPriceRials(toman)} تومان`;
}

const jalali = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

const jalaliWithTime = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatJalali(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return jalali.format(d);
}

export function formatJalaliTime(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return jalaliWithTime.format(d);
}

/** "۳ روز پیش" style relative time. */
export function timeAgoFa(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "همین الان";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${toFaDigits(min)} دقیقه پیش`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${toFaDigits(hr)} ساعت پیش`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${toFaDigits(day)} روز پیش`;
  const month = Math.floor(day / 30);
  if (month < 12) return `${toFaDigits(month)} ماه پیش`;
  return `${toFaDigits(Math.floor(month / 12))} سال پیش`;
}

export function formatRating(value: number | string | null | undefined): string {
  if (value == null) return "—";
  const n = Number(value);
  if (Number.isNaN(n) || n === 0) return "جدید";
  return toFaDigits(n.toFixed(1));
}

const jalaliDay = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
const jalaliMonth = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long" });
const faTime = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" });

/** Split a date into calendar-tile parts: { day: "۴", month: "آذر", time: "۱۸:۳۰" }. */
export function jalaliParts(date: Date | string | null | undefined): { day: string; month: string; time: string } | null {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return null;
  return { day: jalaliDay.format(d), month: jalaliMonth.format(d), time: faTime.format(d) };
}
