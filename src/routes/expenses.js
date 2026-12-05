const express = require('express');
const { z } = require('zod');
const Expense = require('../models/Expense');
const AppError = require('../utils/AppError');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { objectId, escapeRegex, paginationSchema } = require('../utils/helpers');

const router = express.Router();
router.use(protect, restrictTo('admin'));

const idParams = z.object({ id: objectId });

const createSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(100),
  category: z.enum(Expense.CATEGORIES),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
  date: z.coerce.date().default(() => new Date()),
  paymentMethod: z.enum(['cash', 'card', 'upi', 'bank']).default('cash'),
  notes: z.string().trim().max(500).default(''),
});
const updateSchema = createSchema.partial().refine((v) => Object.keys(v).length > 0, {
  message: 'No fields to update',
});

const filterQuery = z.object({
  category: z.enum(Expense.CATEGORIES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
const listQuery = paginationSchema.extend(filterQuery.shape);

const buildFilter = ({ category, from, to, q }) => {
  const filter = {};
  if (category) filter.category = category;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };
  return filter;
};

router.get('/summary', validate({ query: filterQuery }), async (req, res) => {
  const filter = buildFilter(req.valid.query);
  const rows = await Expense.aggregate([
    { $match: filter },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  res.json({
    success: true,
    total: Math.round(total * 100) / 100,
    byCategory: rows.map((r) => ({ category: r._id, total: r.total, count: r.count })),
  });
});

router.get('/', validate({ query: listQuery }), async (req, res) => {
  const { page, limit } = req.valid.query;
  const filter = buildFilter(req.valid.query);
  const [items, total] = await Promise.all([
    Expense.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Expense.countDocuments(filter),
  ]);
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.post('/', validate({ body: createSchema }), async (req, res) => {
  const item = await Expense.create({ ...req.valid.body, createdBy: req.user._id });
  res.status(201).json({ success: true, item });
});

router.put('/:id', validate({ params: idParams, body: updateSchema }), async (req, res) => {
  const item = await Expense.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!item) throw new AppError('Expense not found', 404);
  res.json({ success: true, item });
});

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  const item = await Expense.findByIdAndDelete(req.valid.params.id);
  if (!item) throw new AppError('Expense not found', 404);
  res.json({ success: true, message: 'Expense deleted' });
});

module.exports = router;
