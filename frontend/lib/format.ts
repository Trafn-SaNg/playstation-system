export const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short' }).format(new Date(value));
}
