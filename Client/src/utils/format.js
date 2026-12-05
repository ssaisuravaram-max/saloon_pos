const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const formatMoney = (n) => money.format(Number(n) || 0);

export const formatDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
