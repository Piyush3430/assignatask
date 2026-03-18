const mongoose = require('mongoose');

const subtaskSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  title: { type: String, required: true, trim: true },
  completed: { type: Boolean, default: false },
  createdBy: { type: String, required: true, enum: ['manager', 'tester'] }
}, { timestamps: true });

module.exports = mongoose.model('Subtask', subtaskSchema);
