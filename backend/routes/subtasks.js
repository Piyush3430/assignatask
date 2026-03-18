const express = require('express');
const Subtask = require('../models/Subtask');
const Task = require('../models/Task');
const { auth } = require('../middleware/auth');
const { updateTaskProgress } = require('../utils/taskProgress');

const router = express.Router();

router.use(auth);

// GET /api/subtasks?taskId=xxx
router.get('/', async (req, res) => {
  try {
    const { taskId } = req.query;
    if (!taskId) return res.status(400).json({ message: 'taskId is required.' });
    const subtasks = await Subtask.find({ taskId }).sort({ createdAt: 1 });
    res.json(subtasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/subtasks - Manager creates dev subtasks; Tester creates testing subtasks
router.post('/', async (req, res) => {
  try {
    const { taskId, title, createdBy } = req.body;
    if (!taskId || !title || !createdBy) {
      return res.status(400).json({ message: 'taskId, title and createdBy are required.' });
    }
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    if (createdBy === 'manager' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Only manager can create manager subtasks.' });
    }
    if (createdBy === 'tester' && req.user.role !== 'tester') {
      return res.status(403).json({ message: 'Only tester can create testing subtasks.' });
    }
    if (createdBy === 'tester' && task.testerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only add subtasks to tasks assigned to you.' });
    }
    const subtask = await Subtask.create({ taskId, title, createdBy });
    res.status(201).json(subtask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/subtasks/:id - Toggle completed (developer for manager subtasks, tester for tester subtasks)
router.patch('/:id', async (req, res) => {
  try {
    const subtask = await Subtask.findById(req.params.id).populate('taskId');
    if (!subtask) return res.status(404).json({ message: 'Subtask not found.' });
    const task = subtask.taskId;
    if (subtask.createdBy === 'manager') {
      if (req.user.role !== 'developer' || task.developerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only assigned developer can complete this subtask.' });
      }
    } else {
      if (req.user.role !== 'tester' || task.testerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only assigned tester can complete this subtask.' });
      }
    }
    subtask.completed = req.body.completed !== undefined ? req.body.completed : !subtask.completed;
    await subtask.save();
    const taskId = task._id.toString();
    if (subtask.createdBy === 'manager') {
      const result = await updateTaskProgress(taskId);
      const io = req.app.get('io');
      if (io) io.to(`task:${taskId}`).emit('taskProgress', { taskId, ...result });
    }
    res.json(subtask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
