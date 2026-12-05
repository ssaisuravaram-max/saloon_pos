const express = require('express');
const { z } = require('zod');
const Bill = require('../models/Bill');
const Service = require('../models/Service');
const Customer = require('../models/Customer');
const Counter = require('../models/Counter');
const AppError = require('../utils/AppError');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { objectId, round2, escapeRegex, paginationSchema } = require('../utils/helpers');

const router = express.Router();
router.use(protect);

const idParams = z.object({ id: objectId });

const createSchema = z.object({
  customerId: objectId.nullish(),
  items: z
    .array(
      z.object({
        serviceId: objectId,
        quantity: z.coerce.number().int().min(1).max(100).default(1),
      })
    )
    .min(1, 'Add at least one service')
    .max(50),
  discount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  tip: z.coerce.number().min(0).default(0),
  paymentMethod: z.enum(['cash', 'card', 'upi']),
  notes: z.string().trim().max(500).default(''),
});

const listQuery = paginationSchema.extend({
  status: z.enum(['paid', 'void']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  customerId: objectId.optional(),
});

router.get('/', validate({ query: listQuery }), async (req, res) => {
  const { page, limit, q, status, from, to, customerId } = req.valid.query;
  const filter = {};
  if (status) filter.status = status;
  if (customerId) filter.customer = customerId;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lte = to;
  }
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ billNumber: rx }, { customerName: rx }];
  }

  const [items, total] = await Promise.all([
    Bill.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('createdBy', 'name'),
    Bill.countDocuments(filter),
  ]);
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  const item = await Bill.findById(req.valid.params.id)
    .populate('createdBy', 'name')
    .populate('customer', 'name phone email');
  if (!item) throw new AppError('Bill not found', 404);
  res.json({ success: true, item });
});

// Prices always come from the database, never from the client.
router.post('/', validate({ body: createSchema }), async (req, res) => {
  const { customerId, items, discount, taxRate, tip, paymentMethod, notes } = req.valid.body;

  let customer = null;
  if (customerId) {
    customer = await Customer.findById(customerId);
    if (!customer || !customer.isActive) throw new AppError('Customer not found or inactive', 400);
  }

  const quantities = new Map();
  for (const { serviceId, quantity } of items) {
    quantities.set(serviceId, (quantities.get(serviceId) || 0) + quantity);
  }

  const services = await Service.find({ _id: { $in: [...quantities.keys()] }, isActive: true });
  if (services.length !== quantities.size) {
    throw new AppError('One or more services were not found or are inactive', 400);
  }

  const lines = services.map((s) => {
    const quantity = quantities.get(s.id);
    return { service: s._id, name: s.name, price: s.price, quantity, lineTotal: round2(s.price * quantity) };
  });

  const subtotal = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));
  if (discount > subtotal) throw new AppError('Discount cannot exceed the subtotal', 400);

  const taxable = round2(subtotal - discount);
  const taxAmount = round2((taxable * taxRate) / 100);
  const total = round2(taxable + taxAmount + tip);

  const seq = await Counter.next('bill');
  const bill = await Bill.create({
    billNumber: `INV-${String(seq).padStart(6, '0')}`,
    customer: customer ? customer._id : null,
    customerName: customer ? customer.name : 'Walk-in',
    items: lines,
    subtotal,
    discount,
    taxRate,
    taxAmount,
    tip,
    total,
    paymentMethod,
    notes,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, item: bill });
});

router.patch('/:id/void', restrictTo('admin'), validate({ params: idParams }), async (req, res) => {
  const bill = await Bill.findById(req.valid.params.id);
  if (!bill) throw new AppError('Bill not found', 404);
  if (bill.status === 'void') throw new AppError('Bill is already void', 400);
  bill.status = 'void';
  await bill.save();
  res.json({ success: true, item: bill });
});

module.exports = router;
