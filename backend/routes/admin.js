const express = require('express');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');
const { check, validationResult } = require('express-validator');
const User = require('../models/User');
const Job = require('../models/Job');
const adminAuth = require('../middleware/adminAuth');
const { createRazorpayPaymentLink } = require('../utils/razorpay');

const router = express.Router();

function getAdminConfig() {
  const email = (process.env.ADMIN_EMAIL || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    return null;
  }

  return { email, password };
}

function buildAdminToken(email) {
  return jwt.sign(
    {
      admin: true,
      email
    },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

function formatCurrency(amount) {
  return `Rs ${Number(amount || 0).toFixed(0)}`;
}

function getJobFundingTotal(job) {
  return Number(job.landlordAmount || 0) * Number(job.totalWorkersNeeded || 1);
}

async function attachPaymentLinks(jobs, user) {
  const appBaseUrl = process.env.APP_BASE_URL || 'http://127.0.0.1:5000';

  const enrichedJobs = await Promise.all(
    jobs.map(async (job) => {
      const fallbackUrl = `${appBaseUrl}/pay.html?jobId=${job._id.toString()}`;
      try {
        const totalAmount = getJobFundingTotal(job);
        const paymentLink = await createRazorpayPaymentLink({
          amount: Math.round(totalAmount * 100),
          currency: job.currency || 'INR',
          description: `${job.title} funding`,
          customer: {
            name: user.name || user.username || 'Landlord',
            email: user.email,
            contact: user.phone || ''
          },
          notify: {
            sms: false,
            email: false
          },
          reminder_enable: true,
          callback_url: fallbackUrl,
          callback_method: 'get',
          notes: {
            jobId: job._id.toString(),
            title: job.title,
            totalWorkersNeeded: String(job.totalWorkersNeeded || 1),
            totalFundingAmount: String(totalAmount)
          },
          upi_link: true
        });

        return {
          ...job.toObject(),
          payUrl: paymentLink.short_url || paymentLink.payment_url || fallbackUrl
        };
      } catch (error) {
        return {
          ...job.toObject(),
          payUrl: fallbackUrl
        };
      }
    })
  );

  return enrichedJobs;
}

function createNoticePdfBuffer({ user, unpaidJobs, adminEmail }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('GO FARM WORK Payment Notice', { underline: true });
    doc.moveDown();
    doc.fontSize(11).text(`Date: ${new Date().toLocaleDateString('en-IN')}`);
    doc.text(`Landlord: ${user.name || user.username || 'Landlord'}`);
    doc.text(`Email: ${user.email || '-'}`);
    doc.text(`Phone: ${user.phone || '-'}`);
    doc.text(`Sent by admin: ${adminEmail}`);
    doc.moveDown();
    doc.text('The following approved landlord jobs are still unpaid on your account. Please complete payment at the earliest.');
    doc.moveDown();

    unpaidJobs.forEach((job, index) => {
      const totalAmount = getJobFundingTotal(job);
      const payUrl = job.payUrl || `${process.env.APP_BASE_URL || 'http://127.0.0.1:5000'}/pay.html?jobId=${job._id.toString()}`;
      doc.fontSize(12).text(`${index + 1}. ${job.title}`, { continued: false });
      doc.fontSize(10).text(`Location: ${job.location || '-'}`);
      doc.text(`Landlord Amount: ${formatCurrency(job.landlordAmount)}/day`);
      doc.text(`Workers Needed: ${Number(job.totalWorkersNeeded || 1)} (Male: ${Number(job.maleWorkersNeeded || 0)}, Female: ${Number(job.femaleWorkersNeeded || 0)})`);
      doc.text(`Total Amount: ${formatCurrency(totalAmount)} (${formatCurrency(job.landlordAmount)} x ${Number(job.totalWorkersNeeded || 1)})`);
      doc.text(`Payment Status: ${job.paymentStatus || 'unpaid'}`);
      doc.text(`Pay Now: ${payUrl}`);
      doc.moveDown();
    });

    doc.end();
  });
}

async function sendPaymentNoticeEmail({ user, unpaidJobs, adminEmail }) {
  const noticeEmailUser = (process.env.NOTICE_EMAIL_USER || '').trim();
  const noticeEmailPass = process.env.NOTICE_EMAIL_PASS || '';

  if (!noticeEmailUser || !noticeEmailPass) {
    throw new Error('Notice email is not configured. Add NOTICE_EMAIL_USER and NOTICE_EMAIL_PASS in backend/.env.');
  }

  const jobsWithPaymentLinks = await attachPaymentLinks(unpaidJobs, user);

  const jobsListHtml = jobsWithPaymentLinks
    .map((job) => {
      const totalAmount = getJobFundingTotal(job);
      const payUrl = `${process.env.APP_BASE_URL || 'http://127.0.0.1:5000'}/pay.html?jobId=${job._id.toString()}`;
      return `
        <li>
          <strong>${job.title}</strong> in ${job.location || '-'}:
          ${formatCurrency(job.landlordAmount)}/day,
          total workers ${Number(job.totalWorkersNeeded || 1)},
          total amount ${formatCurrency(totalAmount)},
          payment status ${job.paymentStatus || 'unpaid'}.
          <a href="${payUrl}">Pay Now</a>
        </li>
      `;
    })
    .join('');

  const jobsListText = jobsWithPaymentLinks
    .map((job, index) => {
      const totalAmount = getJobFundingTotal(job);
      const payUrl = job.payUrl || `${process.env.APP_BASE_URL || 'http://127.0.0.1:5000'}/pay.html?jobId=${job._id.toString()}`;
      return `${index + 1}. ${job.title} | ${job.location || '-'} | ${formatCurrency(job.landlordAmount)}/day | workers ${Number(job.totalWorkersNeeded || 1)} | total ${formatCurrency(totalAmount)} | ${job.paymentStatus || 'unpaid'} | Pay Now: ${payUrl}`;
    })
    .join('\n');

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: noticeEmailUser,
      pass: noticeEmailPass
    }
  });

  await transporter.verify();
  const pdfBuffer = await createNoticePdfBuffer({ user, unpaidJobs: jobsWithPaymentLinks, adminEmail });

  const info = await transporter.sendMail({
    from: `"GO FARM WORK" <${noticeEmailUser}>`,
    to: user.email,
    bcc: noticeEmailUser,
    replyTo: noticeEmailUser,
    subject: 'GO FARM WORK payment notice for unpaid landlord jobs',
    html: `
      <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
        <h2>Payment Notice</h2>
        <p>Hello ${user.name || user.username || 'Landlord'},</p>
        <p>This is a payment notice from GO FARM WORK. The following approved landlord jobs are still unpaid on your account:</p>
        <ul>${jobsListHtml}</ul>
        <p>Please complete the pending payment for these jobs at the earliest.</p>
        <p>Sent by admin: ${adminEmail}</p>
      </div>
    `,
    text: [
      `Hello ${user.name || user.username || 'Landlord'},`,
      '',
      'This is a payment notice from GO FARM WORK.',
      'The following approved landlord jobs are still unpaid on your account:',
      jobsListText,
      '',
      'Please see the attached PDF notice for full details.',
      '',
      `Sent by admin: ${adminEmail}`
    ].join('\n'),
    attachments: [
      {
        filename: `payment-notice-${String(user._id)}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted || [],
    rejected: info.rejected || [],
    response: info.response || ''
  };
}

router.post(
  '/login',
  [
    check('email', 'Email is required').isEmail(),
    check('password', 'Password is required').notEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const adminConfig = getAdminConfig();
    if (!adminConfig) {
      return res.status(500).json({ msg: 'Admin credentials are not configured on the server.' });
    }

    const { email, password } = req.body;
    if (email !== adminConfig.email || password !== adminConfig.password) {
      return res.status(401).json({ msg: 'Invalid admin credentials' });
    }

    res.json({
      token: buildAdminToken(adminConfig.email),
      admin: {
        email: adminConfig.email
      }
    });
  }
);

router.get('/me', adminAuth, (req, res) => {
  res.json({
    admin: {
      email: req.admin.email
    }
  });
});

router.get('/overview', adminAuth, async (req, res) => {
  try {
    const [
      totalUsers,
      totalWorkers,
      totalLandlords,
      pendingUsers,
      approvedUsers,
      rejectedUsers,
      totalJobs,
      openJobs,
      assignedJobs,
      fundedJobs,
      paidOutJobs,
      pendingUsersList,
      recentJobs
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ userType: 'work' }),
      User.countDocuments({ userType: 'hire' }),
      User.countDocuments({ approvalStatus: 'pending' }),
      User.countDocuments({ $or: [{ approvalStatus: 'approved' }, { approvalStatus: { $exists: false } }] }),
      User.countDocuments({ approvalStatus: 'rejected' }),
      Job.countDocuments(),
      Job.countDocuments({ status: 'open' }),
      Job.countDocuments({ status: 'assigned' }),
      Job.countDocuments({ paymentStatus: 'paid' }),
      Job.countDocuments({ paymentStatus: 'paid_to_worker' }),
      User.find({ approvalStatus: 'pending' }).sort({ joinDate: -1 }).limit(12).select('-password'),
      Job.find()
        .sort({ postedDate: -1 })
        .limit(8)
        .populate('postedBy', 'name username')
        .populate('assignedWorker', 'name username')
    ]);

    const activity = [
      ...pendingUsersList.map((user) => ({
        id: `user-${user._id}`,
        type: 'user_registered',
        createdAt: user.joinDate,
        title: `${user.name} waiting for approval`,
        detail: `${user.userType === 'hire' ? 'Landlord' : 'Worker'} account requested access`
      })),
      ...recentJobs.map((job) => ({
        id: `job-${job._id}`,
        type: 'job_updated',
        createdAt: job.paidOutAt || job.fundedAt || job.postedDate,
        title: job.title,
        detail: `Status: ${job.status} | Payment: ${job.paymentStatus}`
      }))
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 12);

    res.json({
      summary: {
        totalUsers,
        totalWorkers,
        totalLandlords,
        pendingUsers,
        approvedUsers,
        rejectedUsers,
        totalJobs,
        openJobs,
        assignedJobs,
        fundedJobs,
        paidOutJobs
      },
      pendingUsers: pendingUsersList,
      recentJobs,
      activity
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

router.get('/users', adminAuth, async (req, res) => {
  try {
    const status = String(req.query.status || '').trim();
    const search = String(req.query.search || '').trim();
    const filters = {};

    if (status) {
      if (status === 'approved') {
        filters.$or = [{ approvalStatus: 'approved' }, { approvalStatus: { $exists: false } }];
      } else {
        filters.approvalStatus = status;
      }
    }

    if (search) {
      const searchQuery = ['name', 'username', 'email', 'phone'].map((field) => ({
        [field]: { $regex: search, $options: 'i' }
      }));

      if (filters.$or) {
        filters.$and = [{ $or: filters.$or }, { $or: searchQuery }];
        delete filters.$or;
      } else {
        filters.$or = searchQuery;
      }
    }

    const users = await User.find(filters).sort({ joinDate: -1 }).select('-password');
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

router.patch(
  '/users/:id/approval',
  [
    adminAuth,
    check('approvalStatus', 'Approval status must be pending, approved, or rejected').isIn(['pending', 'approved', 'rejected']),
    check('approvalNotes', 'Approval notes must be a string').optional().isString()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const user = await User.findById(req.params.id).select('-password');
      if (!user) {
        return res.status(404).json({ msg: 'User not found' });
      }

      user.approvalStatus = req.body.approvalStatus;
      user.approvalNotes = req.body.approvalNotes || '';
      user.approvedBy = req.admin.email;
      user.approvedAt = req.body.approvalStatus === 'approved' ? new Date() : null;
      await user.save();

      res.json({
        msg: `User ${req.body.approvalStatus} successfully`,
        user
      });
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  }
);

router.post('/users/:id/send-payment-notice', adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (user.userType !== 'hire') {
      return res.status(400).json({ msg: 'Payment notices can only be sent to landlords.' });
    }

    if ((user.approvalStatus || 'approved') !== 'approved') {
      return res.status(400).json({ msg: 'Only approved landlords can receive payment notices.' });
    }

    const unpaidJobs = await Job.find({
      postedBy: user._id,
      paymentStatus: 'unpaid'
    }).sort({ postedDate: -1 });

    if (!unpaidJobs.length) {
      return res.status(400).json({ msg: 'This landlord has no unpaid jobs.' });
    }

    const mailInfo = await sendPaymentNoticeEmail({
      user,
      unpaidJobs,
      adminEmail: req.admin.email
    });

    res.json({
      msg: `Payment notice sent to ${user.email}`,
      unpaidJobs: unpaidJobs.length,
      mailInfo
    });
  } catch (err) {
    console.error(err.message);
    const message = /Username and Password not accepted|BadCredentials|Invalid login/i.test(err.message || '')
      ? 'Gmail blocked the login. Use a Gmail App Password for NOTICE_EMAIL_PASS, then restart the backend.'
      : (err.message || 'Unable to send payment notice');
    res.status(500).json({ msg: message });
  }
});

router.get('/jobs', adminAuth, async (req, res) => {
  try {
    const jobs = await Job.find()
      .sort({ postedDate: -1 })
      .populate('postedBy', 'name username email phone')
      .populate('assignedWorker', 'name username email phone')
      .populate('applicants', 'name username email phone');

    res.json(jobs);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
