const express = require('express');
const { z } = require('zod');
const Customer = require('../models/Customer');
const Bill = require('../models/Bill');
const AppError = require('../utils/AppError');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { objectId, escapeRegex, paginationSchema } = require('../utils/helpers');

const router = express.Router();
router.use(protect);

const idParams = z.object({ id: objectId });

// Stored without spaces or dashes so the same number cannot be saved twice.
const phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s\-()]/g, ''))
  .pipe(z.string().regex(/^\+?\d{7,15}$/, 'Enter a valid mobile number'));

const createSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  phone,
  email: z.union([z.literal(''), z.string().trim().toLowerCase().pipe(z.email('Invalid email'))]).default(''),
  notes: z.string().trim().max(500).default(''),
  isActive: z.boolean().default(true),
});
const updateSchema = createSchema.partial().refine((v) => Object.keys(v).length > 0, {
  message: 'No fields to update',
});

const listQuery = paginationSchema.extend({
  active: z.enum(['true', 'false']).optional(),
});

router.get('/', validate({ query: listQuery }), async (req, res) => {
  const { page, limit, q, active } = req.valid.query;
  const filter = {};
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    const phoneRx = { $regex: escapeRegex(q.replace(/[\s\-()]/g, '')) };
    filter.$or = [{ name: rx }, { phone: phoneRx }, { email: rx }];
  }
  if (active) filter.isActive = active === 'true';

  const [items, total] = await Promise.all([
    Customer.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Customer.countDocuments(filter),
  ]);
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  const item = await Customer.findById(req.valid.params.id);
  if (!item) throw new AppError('Customer not found', 404);
  res.json({ success: true, item });
});

router.post('/', validate({ body: createSchema }), async (req, res) => {
  const item = await Customer.create(req.valid.body);
  res.status(201).json({ success: true, item });
});

router.put('/:id', validate({ params: idParams, body: updateSchema }), async (req, res) => {
  const item = await Customer.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
    new: true,
    runValidators: true,
  });
  if (!item) throw new AppError('Customer not found', 404);
  res.json({ success: true, item });
});

// Customers with billing history are deactivated instead of removed.
router.delete('/:id', restrictTo('admin'), validate({ params: idParams }), async (req, res) => {
  const { id } = req.valid.params;
  const item = await Customer.findById(id);
  if (!item) throw new AppError('Customer not found', 404);

  if (await Bill.exists({ customer: id })) {
    item.isActive = false;
    await item.save();
    return res.json({ success: true, deactivated: true, message: 'Customer has bills and was deactivated' });
  }
  await item.deleteOne();
  res.json({ success: true, deactivated: false, message: 'Customer deleted' });
});

module.exports = router;
