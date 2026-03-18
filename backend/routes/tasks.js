const express = require('express');
const Task = require('../models/Task');
const Subtask = require('../models/Subtask');
const { auth, requireRole } = require('../middleware/auth');
const { updateTaskProgress } = require('../utils/taskProgress');

const router = express.Router();

router.use(auth);

// GET /api/tasks - List tasks (role-based)
router.get('/', async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'developer') filter.developerId = req.user._id;
    if (req.user.role === 'tester') filter.testerId = req.user._id;
    const tasks = await Task.find(filter)
      .populate('developerId', 'name email')
      .populate('testerId', 'name email')
      .sort({ updatedAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/tasks/stats - Manager dashboard stats
router.get('/stats', requireRole('manager'), async (req, res) => {
  try {
    const [total, inProgress, testing, bugFound, completed] = await Promise.all([
      Task.countDocuments(),
      Task.countDocuments({ status: 'in_progress' }),
      Task.countDocuments({ status: 'testing' }),
      Task.countDocuments({ status: 'bug_found' }),
      Task.countDocuments({ status: 'completed' })
    ]);
    const assigned = await Task.countDocuments({ status: 'assigned' });
    res.json({ total, assigned, inProgress, testing, bugFound, completed });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/tasks/:id
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('developerId', 'name email')
      .populate('testerId', 'name email');
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    const isDev = req.user.role === 'developer' && task.developerId._id.toString() === req.user._id.toString();
    const isTester = req.user.role === 'tester' && task.testerId._id.toString() === req.user._id.toString();
    const isManager = req.user.role === 'manager';
    if (!isDev && !isTester && !isManager) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/tasks - Manager creates task
router.post('/', requireRole('manager'), async (req, res) => {
  try {
    const { title, description, developerId, testerId, deadline, subtasks } = req.body;
    if (!title || !developerId || !testerId) {
      return res.status(400).json({ message: 'Title, developerId and testerId are required.' });
    }
    const task = await Task.create({
      title,
      description: description || '',
      developerId,
      testerId,
      deadline: deadline ? new Date(deadline) : undefined
    });
    if (subtasks && Array.isArray(subtasks) && subtasks.length > 0) {
      await Subtask.insertMany(subtasks.map(t => ({ taskId: task._id, title: t.title, createdBy: 'manager' })));
    }
    const updated = await updateTaskProgress(task._id);
    const populated = await Task.findById(task._id)
      .populate('developerId', 'name email')
      .populate('testerId', 'name email');
    res.status(201).json({ ...populated.toObject(), progress: updated.progress });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/tasks/:id - Update status (send to tester, approve, etc.)
router.patch('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    const { status, successMessage } = req.body;

    if (status === 'testing') {
      if (req.user.role !== 'developer' || task.developerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only assigned developer can send task to tester.' });
      }
      const managerSubtasks = await Subtask.find({ taskId: task._id, createdBy: 'manager' });
      const allDone = managerSubtasks.length > 0 && managerSubtasks.every(s => s.completed);
      if (!allDone) {
        return res.status(400).json({ message: 'Complete all subtasks before sending to tester.' });
      }
      task.status = 'testing';
    } else if (status === 'completed') {
      if (req.user.role !== 'tester' || task.testerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only assigned tester can approve task.' });
      }
      task.status = 'completed';
      task.successMessage = successMessage || 'Task approved successfully.';
    } else if (status === 'in_progress' || status === 'bug_found') {
      if (status === 'in_progress' && task.status === 'bug_found') {
        if (req.user.role !== 'developer' && req.user.role !== 'manager') {
          return res.status(403).json({ message: 'Only developer or manager can set back to in progress.' });
        }
        task.status = 'in_progress';
      }
    }

    await task.save();
    const populated = await Task.findById(task._id)
      .populate('developerId', 'name email')
      .populate('testerId', 'name email');
    const io = req.app.get('io');
    if (io) {
      io.to(`task:${task._id}`).emit('taskUpdated', populated);
      io.emit('tasksListUpdated');
    }
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// After subtask toggle, progress is updated via subtasks route (emits socket). Optionally recalc here.
router.post('/:id/recalc-progress', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    const result = await updateTaskProgress(task._id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
