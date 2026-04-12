const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Job = require('../models/Job');
const User = require('../models/User');
const { createRazorpayOrder, createRazorpayTransfer, getRazorpayConfig, verifyPaymentSignature } = require('../utils/razorpay');

function getJobFundingTotal(job) {
  return Number(job.landlordAmount || 0) * Number(job.totalWorkersNeeded || 1);
}

// @route    POST api/payments/create-order
router.post(
  '/create-order',
  [auth, check('jobId', 'Job ID is required').notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const landlord = await User.findById(req.user.id).select('userType name email phone');
      if (!landlord || landlord.userType !== 'hire') {
        return res.status(403).json({ msg: 'Only landlords can create payment orders' });
      }

      const job = await Job.findOne({ _id: req.body.jobId, postedBy: req.user.id });
      if (!job) {
        return res.status(404).json({ msg: 'Job not found' });
      }

      if (['paid', 'payout_pending', 'paid_to_worker'].includes(job.paymentStatus)) {
        return res.status(400).json({ msg: 'This job is already funded' });
      }

      const totalFundingAmount = getJobFundingTotal(job);

      const order = await createRazorpayOrder({
        amount: Math.round(totalFundingAmount * 100),
        currency: job.currency || 'INR',
        receipt: `job_${job._id.toString().slice(-12)}`,
        notes: {
          jobId: job._id.toString(),
          title: job.title,
          landlordAmount: String(job.landlordAmount),
          totalWorkersNeeded: String(job.totalWorkersNeeded || 1),
          totalFundingAmount: String(totalFundingAmount),
          workerAmount: String(job.workerAmount),
          platformFee: String(job.platformFee)
        }
      });

      job.razorpayOrderId = order.id;
      job.paymentStatus = 'order_created';
      await job.save();

      res.json({
        keyId: getRazorpayConfig().keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        jobId: job._id,
        title: job.title,
        landlordAmount: job.landlordAmount,
        totalWorkersNeeded: job.totalWorkersNeeded,
        totalFundingAmount,
        workerAmount: job.workerAmount,
        platformFee: job.platformFee,
        landlord: {
          name: landlord.name,
          email: landlord.email,
          contact: landlord.phone
        }
      });
    } catch (err) {
      console.error(err.response?.data || err.message);
      res.status(500).json({
        msg: err.message || 'Unable to create Razorpay order'
      });
    }
  }
);

// @route    POST api/payments/verify
router.post(
  '/verify',
  [
    auth,
    check('jobId', 'Job ID is required').notEmpty(),
    check('razorpay_order_id', 'Razorpay order ID is required').notEmpty(),
    check('razorpay_payment_id', 'Razorpay payment ID is required').notEmpty(),
    check('razorpay_signature', 'Razorpay signature is required').notEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const job = await Job.findOne({ _id: req.body.jobId, postedBy: req.user.id });
      if (!job) {
        return res.status(404).json({ msg: 'Job not found' });
      }

      const isValid = verifyPaymentSignature({
        orderId: req.body.razorpay_order_id,
        paymentId: req.body.razorpay_payment_id,
        signature: req.body.razorpay_signature
      });

      if (!isValid || job.razorpayOrderId !== req.body.razorpay_order_id) {
        return res.status(400).json({ msg: 'Payment verification failed' });
      }

      job.razorpayPaymentId = req.body.razorpay_payment_id;
      job.razorpaySignature = req.body.razorpay_signature;
      job.paymentStatus = 'paid';
      job.fundedAt = new Date();
      await job.save();

      res.json({
        msg: 'Payment verified successfully',
        job
      });
    } catch (err) {
      console.error(err.response?.data || err.message);
      res.status(500).json({ msg: err.message || 'Unable to verify payment' });
    }
  }
);

// @route    POST api/payments/release-worker
router.post(
  '/release-worker',
  [auth, check('jobId', 'Job ID is required').notEmpty(), check('workerId', 'Worker ID is required').notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const landlord = await User.findById(req.user.id).select('userType');
      if (!landlord || landlord.userType !== 'hire') {
        return res.status(403).json({ msg: 'Only landlords can release worker payment' });
      }

      const job = await Job.findOne({ _id: req.body.jobId, postedBy: req.user.id });
      if (!job) {
        return res.status(404).json({ msg: 'Job not found' });
      }

      if (job.paymentStatus !== 'paid') {
        return res.status(400).json({ msg: 'Job payment has not been collected yet' });
      }

      const worker = await User.findById(req.body.workerId).select('userType name razorpayLinkedAccountId payoutEnabled');
      if (!worker || worker.userType !== 'work') {
        return res.status(404).json({ msg: 'Worker not found' });
      }

      if (!worker.razorpayLinkedAccountId || !worker.payoutEnabled) {
        return res.status(400).json({ msg: 'Worker payout account is not ready. Add a Razorpay linked account first.' });
      }

      const transfer = await createRazorpayTransfer(job.razorpayPaymentId, {
        transfers: [
          {
            account: worker.razorpayLinkedAccountId,
            amount: Math.round(job.workerAmount * 100),
            currency: job.currency || 'INR',
            notes: {
              jobId: job._id.toString(),
              workerId: worker._id.toString(),
              platformFee: String(job.platformFee)
            }
          }
        ]
      });

      job.assignedWorker = worker._id;
      job.paymentStatus = 'paid_to_worker';
      job.payoutStatus = 'paid';
      job.payoutReferenceId = transfer.items?.[0]?.id || '';
      job.paidOutAt = new Date();
      await job.save();

      res.json({
        msg: 'Worker payout released successfully',
        payoutReferenceId: job.payoutReferenceId,
        workerAmount: job.workerAmount,
        platformFee: job.platformFee
      });
    } catch (err) {
      console.error(err.response?.data || err.message);
      res.status(500).json({ msg: err.message || 'Unable to release worker payout' });
    }
  }
);

module.exports = router;
