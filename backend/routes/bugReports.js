const express = require('express');
const BugReport = require('../models/BugReport');
const Task = require('../models/Task');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET /api/bug-reports?taskId=xxx
router.get('/', async (req, res) => {
  try {
    const { taskId } = req.query;
    const filter = taskId ? { taskId } : {};
    if (req.user.role === 'developer') {
      const tasks = await Task.find({ developerId: req.user._id }).select('_id');
      filter.taskId = { $in: tasks.map(t => t._id) };
    }
    if (req.user.role === 'tester') filter.testerId = req.user._id;
    const reports = await BugReport.find(filter).populate('testerId', 'name email').sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/bug-reports - Tester sends bug to developer
router.post('/', requireRole('tester'), async (req, res) => {
  try {
    const { taskId, message } = req.body;
    if (!taskId || !message) {
      return res.status(400).json({ message: 'taskId and message are required.' });
    }
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    if (task.testerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only report bugs for tasks assigned to you.' });
    }
    const report = await BugReport.create({ taskId, testerId: req.user._id, message });
    task.status = 'bug_found';
    await task.save();
    res.status(201).json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
