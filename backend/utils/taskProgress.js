const Subtask = require('../models/Subtask');
const Task = require('../models/Task');

async function updateTaskProgress(taskId) {
  const subtasks = await Subtask.find({ taskId, createdBy: 'manager' });
  const total = subtasks.length;
  const completed = subtasks.filter(s => s.completed).length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  await Task.findByIdAndUpdate(taskId, { progress });
  return { progress, total, completed };
}

module.exports = { updateTaskProgress };
