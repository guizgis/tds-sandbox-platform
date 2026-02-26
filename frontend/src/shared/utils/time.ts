const logTimeZone = import.meta.env.VITE_LOG_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

function safeDate(value: string | number | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function formatParts(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((item) => [item.type, item.value]));
  return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`;
}

export function formatLocalDateTime(value: string | number | Date | null | undefined): string {
  if (!value) return '-';
  const date = safeDate(value);
  if (!date) return String(value);
  return formatParts(date, logTimeZone);
}

export function formatLocalDateTimeWithZone(value: string | number | Date | null | undefined): string {
  const formatted = formatLocalDateTime(value);
  if (formatted === '-' || !value) return formatted;
  return `${formatted} (${logTimeZone})`;
}

export function getLogTimeZone(): string {
  return logTimeZone;
}
