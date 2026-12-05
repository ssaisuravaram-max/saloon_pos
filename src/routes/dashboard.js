const express = require('express');
const { z } = require('zod');
const Bill = require('../models/Bill');
const Customer = require('../models/Customer');
const Service = require('../models/Service');
const Expense = require('../models/Expense');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { round2 } = require('../utils/helpers');

const router = express.Router();
router.use(protect);

// Day buckets must use the server's timezone, otherwise late-night bills land on the wrong day.
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Percent change; null means there is no earlier value to compare against.
const pct = (cur, prev) => {
  if (cur === prev) return 0;
  if (prev <= 0) return null;
  return Math.round(((cur - prev) / prev) * 1000) / 10;
};

const billTotals = async (from, to) => {
  const [r] = await Bill.aggregate([
    { $match: { status: 'paid', createdAt: { $gte: from, $lt: to } } },
    { $group: { _id: null, revenue: { $sum: '$total' }, bills: { $sum: 1 } } },
  ]);
  return { revenue: r?.revenue || 0, bills: r?.bills || 0 };
};

const expenseTotal = async (from, to) => {
  const [r] = await Expense.aggregate([
    { $match: { date: { $gte: from, $lt: to } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  return r?.total || 0;
};

const rangeQuery = z.object({ range: z.enum(['7d', '30d', 'month']).default('7d') });

router.get('/', validate({ query: rangeQuery }), async (req, res) => {
  const { range } = req.valid.query;
  const isAdmin = req.user.role === 'admin';

  const now = new Date();
  const today = addDays(now, 0);
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const rangeStart = range === '7d' ? addDays(today, -6) : range === '30d' ? addDays(today, -29) : monthStart;

  // Compare month-to-date with the same span of the previous month.
  const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthEnd = new Date(Math.min(addDays(prevMonthStart, today.getDate()).getTime(), monthStart.getTime()));

  const [todayT, yesterdayT, daily, topServices, customers, services, monthT, prevMonthT, monthExp, prevMonthExp] =
    await Promise.all([
      billTotals(today, tomorrow),
      billTotals(yesterday, today),
      Bill.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: rangeStart, $lt: tomorrow } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
            revenue: { $sum: '$total' },
            bills: { $sum: 1 },
          },
        },
      ]),
      Bill.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: rangeStart, $lt: tomorrow } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            count: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { count: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Customer.countDocuments({ isActive: true }),
      Service.countDocuments({ isActive: true }),
      isAdmin ? billTotals(monthStart, tomorrow) : null,
      isAdmin ? billTotals(prevMonthStart, prevMonthEnd) : null,
      isAdmin ? expenseTotal(monthStart, tomorrow) : 0,
      isAdmin ? expenseTotal(prevMonthStart, prevMonthEnd) : 0,
    ]);

  const byDay = new Map(daily.map((d) => [d._id, d]));
  const dayCount = Math.round((today - rangeStart) / 86400000) + 1;
  const series = Array.from({ length: dayCount }, (_, i) => {
    const key = dayKey(addDays(rangeStart, i));
    const hit = byDay.get(key);
    return { date: key, revenue: hit ? round2(hit.revenue) : 0, bills: hit ? hit.bills : 0 };
  });

  let month = null;
  if (isAdmin) {
    const profit = round2(monthT.revenue - monthExp);
    const prevProfit = round2(prevMonthT.revenue - prevMonthExp);
    month = {
      revenue: monthT.revenue,
      expenses: monthExp,
      profit,
      trends: {
        revenue: pct(monthT.revenue, prevMonthT.revenue),
        expenses: pct(monthExp, prevMonthExp),
        profit: pct(profit, prevProfit),
      },
    };
  }

  res.json({
    success: true,
    todayRevenue: todayT.revenue,
    todayBills: todayT.bills,
    trends: {
      revenue: pct(todayT.revenue, yesterdayT.revenue),
      bills: pct(todayT.bills, yesterdayT.bills),
    },
    customers,
    services,
    range,
    series,
    topServices: topServices.map((s) => ({ name: s._id, count: s.count, revenue: s.revenue })),
    ...(month && { month }),
  });
});

module.exports = router;
