const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  username: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true, trim: true },
  password: { type: String, required: true },
  userType: { type: String, enum: ['hire', 'work'], required: true },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved'
  },
  approvalNotes: { type: String, default: '' },
  approvedAt: { type: Date, default: null },
  approvedBy: { type: String, default: '' },
  avatar: { type: String, default: '' },
  skills: [String],
  razorpayLinkedAccountId: { type: String, default: '' },
  payoutEnabled: { type: Boolean, default: false },
  rating: { type: Number, default: 0 },
  reviews: { type: Number, default: 0 },
  joinDate: { type: Date, default: Date.now },
  verified: { type: Boolean, default: false }
});

module.exports = mongoose.model('User', UserSchema);
