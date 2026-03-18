const mongoose = require('mongoose');

const bugReportSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  testerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  status: { type: String, default: 'open', enum: ['open', 'resolved'] }
}, { timestamps: true });

module.exports = mongoose.model('BugReport', bugReportSchema);
