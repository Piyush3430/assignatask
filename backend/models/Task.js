const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  developerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  testerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['assigned', 'in_progress', 'testing', 'bug_found', 'completed'],
    default: 'assigned'
  },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  deadline: { type: Date },
  successMessage: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);
