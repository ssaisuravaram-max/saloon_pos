const mongoose = require('mongoose');

const CATEGORIES = ['rent', 'salary', 'utilities', 'supplies', 'marketing', 'maintenance', 'other'];

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, required: true, default: Date.now },
    paymentMethod: { type: String, enum: ['cash', 'card', 'upi', 'bank'], default: 'cash' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1, date: -1 });

const Expense = mongoose.model('Expense', expenseSchema);
Expense.CATEGORIES = CATEGORIES;

module.exports = Expense;
