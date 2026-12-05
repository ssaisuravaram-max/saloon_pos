const express = require('express');
const { z } = require('zod');
const Service = require('../models/Service');
const Bill = require('../models/Bill');
const AppError = require('../utils/AppError');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { objectId, escapeRegex, paginationSchema } = require('../utils/helpers');

const router = express.Router();
router.use(protect);

const idParams = z.object({ id: objectId });

const createSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  durationMinutes: z.coerce.number().int().min(1).max(1440).default(30),
  description: z.string().trim().max(500).default(''),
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
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };
  if (active) filter.isActive = active === 'true';

  const [items, total] = await Promise.all([
    Service.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Service.countDocuments(filter),
  ]);
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  const item = await Service.findById(req.valid.params.id);
  if (!item) throw new AppError('Service not found', 404);
  res.json({ success: true, item });
});

router.post('/', restrictTo('admin'), validate({ body: createSchema }), async (req, res) => {
  const item = await Service.create(req.valid.body);
  res.status(201).json({ success: true, item });
});

router.put(
  '/:id',
  restrictTo('admin'),
  validate({ params: idParams, body: updateSchema }),
  async (req, res) => {
    const item = await Service.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
      new: true,
      runValidators: true,
    });
    if (!item) throw new AppError('Service not found', 404);
    res.json({ success: true, item });
  }
);

// Services used on past bills are deactivated instead of removed.
router.delete('/:id', restrictTo('admin'), validate({ params: idParams }), async (req, res) => {
  const { id } = req.valid.params;
  const item = await Service.findById(id);
  if (!item) throw new AppError('Service not found', 404);

  if (await Bill.exists({ 'items.service': id })) {
    item.isActive = false;
    await item.save();
    return res.json({ success: true, deactivated: true, message: 'Service is used in bills and was deactivated' });
  }
  await item.deleteOne();
  res.json({ success: true, deactivated: false, message: 'Service deleted' });
});

module.exports = router;
