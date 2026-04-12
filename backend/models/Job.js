const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  location: { type: String, required: true },
  budget: { type: String, required: true },
  landlordAmount: { type: Number, required: true },
  workerAmount: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  totalWorkersNeeded: { type: Number, required: true, min: 1 },
  maleWorkersNeeded: { type: Number, default: 0, min: 0 },
  femaleWorkersNeeded: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'INR' },
  jobType: { type: String, required: true },
  experience: { type: String, required: true },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedWorker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  postedDate: { type: Date, default: Date.now },
  status: { type: String, default: 'open' },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'order_created', 'paid', 'payout_pending', 'paid_to_worker'],
    default: 'unpaid'
  },
  payoutStatus: {
    type: String,
    enum: ['not_started', 'pending', 'paid', 'failed'],
    default: 'not_started'
  },
  razorpayOrderId: { type: String, default: '' },
  razorpayPaymentId: { type: String, default: '' },
  razorpaySignature: { type: String, default: '' },
  payoutReferenceId: { type: String, default: '' },
  fundedAt: { type: Date, default: null },
  paidOutAt: { type: Date, default: null },
  applicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
});

module.exports = mongoose.model('Job', JobSchema);
