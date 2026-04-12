const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { check, validationResult } = require('express-validator');
const Job = require('../models/Job');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { computeMarketplaceAmounts, formatDailyBudget } = require('../utils/pricing');

function getOptionalUserId(req) {
  const rawHeader = req.header('Authorization') || '';
  const token = rawHeader.startsWith('Bearer ') ? rawHeader.slice(7) : '';

  if (!token || !process.env.JWT_SECRET) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.user?.id || null;
  } catch (error) {
    return null;
  }
}

// @route    GET api/jobs
router.get('/', async (req, res) => {
  try {
    const filters = {};
    const viewerId = getOptionalUserId(req);
    const viewer = viewerId ? await User.findById(viewerId).select('userType') : null;
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();

    if (category) {
      filters.category = new RegExp(`^${category}$`, 'i');
    }

    if (search) {
      filters.$or = ['title', 'category', 'location', 'description', 'jobType', 'experience'].map((field) => ({
        [field]: { $regex: search, $options: 'i' }
      }));
    }

    if (viewer?.userType === 'hire') {
      filters.postedBy = viewerId;
    }

    const jobs = await Job.find(filters)
      .sort({ postedDate: -1 })
      .populate('postedBy', 'name username userType')
      .populate('assignedWorker', 'name username phone email avatar userType')
      .populate('applicants', 'name username phone email avatar userType');

    res.json(jobs);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route    POST api/jobs
router.post(
  '/',
  [
    auth,
    check('title', 'Title is required').notEmpty(),
    check('category', 'Category is required').notEmpty(),
    check('description', 'Description is required').notEmpty(),
    check('location', 'Location is required').notEmpty(),
    check('landlordAmount', 'Landlord amount is required').notEmpty(),
    check('totalWorkersNeeded', 'Total workers needed is required').isInt({ min: 1 }),
    check('maleWorkersNeeded', 'Male workers needed must be 0 or more').optional().isInt({ min: 0 }),
    check('femaleWorkersNeeded', 'Female workers needed must be 0 or more').optional().isInt({ min: 0 }),
    check('jobType', 'Job type is required').notEmpty(),
    check('experience', 'Experience is required').notEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      category,
      description,
      location,
      landlordAmount,
      totalWorkersNeeded,
      maleWorkersNeeded = 0,
      femaleWorkersNeeded = 0,
      jobType,
      experience
    } = req.body;

    try {
      const user = req.user?.id ? await User.findById(req.user.id) : null;
      if (!user || user.userType !== 'hire') {
        return res.status(403).json({ msg: 'Only landlords can post work' });
      }

      const totalNeeded = Number(totalWorkersNeeded);
      const maleNeeded = Number(maleWorkersNeeded || 0);
      const femaleNeeded = Number(femaleWorkersNeeded || 0);

      if (maleNeeded + femaleNeeded > totalNeeded) {
        return res.status(400).json({ msg: 'Male and female worker counts cannot be more than total workers needed.' });
      }

      const pricing = computeMarketplaceAmounts(landlordAmount);

      const job = new Job({
        title,
        category,
        description,
        location,
        budget: formatDailyBudget(pricing.workerAmount),
        landlordAmount: pricing.landlordAmount,
        workerAmount: pricing.workerAmount,
        platformFee: pricing.platformFee,
        totalWorkersNeeded: totalNeeded,
        maleWorkersNeeded: maleNeeded,
        femaleWorkersNeeded: femaleNeeded,
        currency: pricing.currency,
        jobType,
        experience,
        postedBy: req.user.id
      });

      await job.save();
      res.json(job);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  }
);

// @route    POST api/jobs/:id/apply
router.post('/:id/apply', auth, async (req, res) => {
  try {
    const user = req.user?.id ? await User.findById(req.user.id).select('userType name username') : null;
    if (!user || user.userType !== 'work') {
      return res.status(403).json({ msg: 'Only workers can apply for jobs' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ msg: 'Job not found' });
    }

    if (job.status !== 'open') {
      return res.status(400).json({ msg: 'This job is no longer open' });
    }

    if (job.assignedWorker) {
      return res.status(400).json({ msg: 'This job has already been assigned' });
    }

    const alreadyApplied = job.applicants.some((applicantId) => String(applicantId) === String(req.user.id));
    if (!alreadyApplied) {
      job.applicants.push(req.user.id);
      await job.save();
    }

    const updatedJob = await Job.findById(job._id)
      .populate('postedBy', 'name username userType')
      .populate('assignedWorker', 'name username phone email avatar userType')
      .populate('applicants', 'name username phone email avatar userType');
    res.json({
      msg: alreadyApplied ? 'You already applied for this job.' : 'Applied for the job successfully.',
      job: updatedJob
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route    POST api/jobs/:id/accept
router.post('/:id/accept', auth, [check('workerId', 'Worker ID is required').notEmpty()], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const landlord = req.user?.id ? await User.findById(req.user.id).select('userType') : null;
    if (!landlord || landlord.userType !== 'hire') {
      return res.status(403).json({ msg: 'Only landlords can accept workers' });
    }

    const job = await Job.findOne({ _id: req.params.id, postedBy: req.user.id });
    if (!job) {
      return res.status(404).json({ msg: 'Job not found' });
    }

    if (job.assignedWorker) {
      return res.status(400).json({ msg: 'A worker has already been accepted for this job.' });
    }

    const workerId = String(req.body.workerId);
    const hasApplied = job.applicants.some((applicantId) => String(applicantId) === workerId);
    if (!hasApplied) {
      return res.status(400).json({ msg: 'That worker has not applied for this job.' });
    }

    const worker = await User.findById(workerId).select('userType name username phone');
    if (!worker || worker.userType !== 'work') {
      return res.status(404).json({ msg: 'Worker not found' });
    }

    job.assignedWorker = worker._id;
    job.status = 'assigned';
    await job.save();

    const updatedJob = await Job.findById(job._id)
      .populate('postedBy', 'name username userType')
      .populate('assignedWorker', 'name username phone email avatar userType')
      .populate('applicants', 'name username phone email avatar userType');

    res.json({
      msg: `${worker.name || worker.username} accepted for this job.`,
      job: updatedJob
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
