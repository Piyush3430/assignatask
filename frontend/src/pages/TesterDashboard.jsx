import React, { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { tasks as tasksApi, subtasks as subtasksApi, bugReports as bugReportsApi } from '../api/client';
import ProgressBar from '../components/ProgressBar';
import StatusBadge from '../components/StatusBadge';
import './TesterDashboard.css';

export default function TesterDashboard() {
  const [taskList, setTaskList] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [subtasksByTask, setSubtasksByTask] = useState({});
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [bugMessage, setBugMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const socket = useSocket();

  const fetchTasks = useCallback(() => tasksApi.list().then(setTaskList).catch(console.error), []);

  useEffect(() => {
    fetchTasks().finally(() => setLoading(false));
  }, [fetchTasks]);

  useEffect(() => {
    if (!socket) return;
    socket.on('taskUpdated', (task) => setTaskList((prev) => prev.map((t) => t._id === task._id ? task : t)));
    socket.on('tasksListUpdated', fetchTasks);
    return () => {
      socket.off('taskUpdated');
      socket.off('tasksListUpdated');
    };
  }, [socket, fetchTasks]);

  useEffect(() => {
    if (!expandedId) return;
    if (socket) socket.emit('joinTask', expandedId);
    subtasksApi.list(expandedId).then((list) => setSubtasksByTask((p) => ({ ...p, [expandedId]: list }))).catch(console.error);
    return () => { if (socket) socket.emit('leaveTask', expandedId); };
  }, [expandedId, socket]);

  const testingTasks = taskList.filter((t) => t.status === 'testing' || t.status === 'bug_found' || t.status === 'completed');

  const addTestingSubtask = async () => {
    const title = newSubtaskTitle.trim();
    if (!title || !expandedId) return;
    try {
      await subtasksApi.add({ taskId: expandedId, title, createdBy: 'tester' });
      const list = await subtasksApi.list(expandedId);
      setSubtasksByTask((p) => ({ ...p, [expandedId]: list }));
      setNewSubtaskTitle('');
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleTesterSubtask = async (subtaskId, completed) => {
    try {
      await subtasksApi.toggle(subtaskId, completed);
      const list = subtasksByTask[expandedId] || [];
      setSubtasksByTask((p) => ({
        ...p,
        [expandedId]: list.map((s) => s._id === subtaskId ? { ...s, completed } : s)
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const sendBug = async (taskId) => {
    const msg = bugMessage.trim();
    if (!msg) return;
    setActionLoading('bug');
    try {
      await bugReportsApi.add(taskId, msg);
      setBugMessage('');
      fetchTasks();
      setExpandedId(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const approveTask = async (taskId) => {
    setActionLoading('approve');
    try {
      await tasksApi.update(taskId, { status: 'completed', successMessage: successMessage.trim() || 'Approved by tester.' });
      setSuccessMessage('');
      fetchTasks();
      setExpandedId(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const testerSubtasks = (taskId) => (subtasksByTask[taskId] || []).filter((s) => s.createdBy === 'tester');

  if (loading) return <div className="dashboard-loading">Loading...</div>;

  return (
    <div className="tester-dash animate-fade-in">
      <h1>Tester Dashboard</h1>
      <p className="dash-desc">Tasks sent for testing. Add testing subtasks, then approve or send bugs back.</p>

      <div className="task-list">
        {testingTasks.length === 0 ? (
          <p className="empty-msg">No tasks in testing yet.</p>
        ) : (
          testingTasks.map((task) => (
            <div key={task._id} className="task-card tester-task-card">
              <div className="task-card-main" onClick={() => setExpandedId(expandedId === task._id ? null : task._id)}>
                <div>
                  <h3>{task.title}</h3>
                  <p className="task-meta">Developer: {task.developerId?.name}</p>
                </div>
                <div className="task-card-right">
                  <StatusBadge status={task.status} />
                  <span className="expand-icon">{expandedId === task._id ? '▼' : '▶'}</span>
                </div>
              </div>

              {expandedId === task._id && (
                <div className="task-expanded animate-fade-in">
                  {task.description && <p className="task-desc">{task.description}</p>}
                  <div className="subtasks-section">
                    <h4>Manager subtasks (dev)</h4>
                    <ul className="subtask-list">
                      {(subtasksByTask[task._id] || []).filter((s) => s.createdBy === 'manager').map((s) => (
                        <li key={s._id} className="subtask-item">
                          <span className={s.completed ? 'done' : ''}>{s.title}</span>
                          {s.completed && <span className="check">✓</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="subtasks-section">
                    <h4>Your testing subtasks</h4>
                    <div className="subtask-add">
                      <input value={newSubtaskTitle} onChange={(e) => setNewSubtaskTitle(e.target.value)} placeholder="Add testing step" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTestingSubtask())} />
                      <button type="button" className="btn btn-ghost btn-sm" onClick={addTestingSubtask}>Add</button>
                    </div>
                    <ul className="subtask-list">
                      {testerSubtasks(task._id).map((s) => (
                        <li key={s._id} className="subtask-item">
                          <label>
                            <input type="checkbox" checked={s.completed} onChange={() => toggleTesterSubtask(s._id, !s.completed)} />
                            <span className={s.completed ? 'done' : ''}>{s.title}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {task.status === 'testing' && (
                    <div className="tester-actions">
                      <div className="action-group">
                        <label>Bug message (send back to developer)</label>
                        <textarea value={bugMessage} onChange={(e) => setBugMessage(e.target.value)} placeholder="Describe the bug..." rows={2} />
                        <button type="button" className="btn btn-danger" disabled={!bugMessage.trim() || actionLoading} onClick={() => sendBug(task._id)}>
                          {actionLoading === 'bug' ? 'Sending...' : 'Send Error to Developer'}
                        </button>
                      </div>
                      <div className="action-group">
                        <label>Success message (approve task)</label>
                        <input value={successMessage} onChange={(e) => setSuccessMessage(e.target.value)} placeholder="Optional success note" />
                        <button type="button" className="btn btn-success" disabled={!!actionLoading} onClick={() => approveTask(task._id)}>
                          {actionLoading === 'approve' ? 'Sending...' : 'Approve Task'}
                        </button>
                      </div>
                    </div>
                  )}
                  {task.status === 'completed' && task.successMessage && (
                    <p className="success-msg">✓ {task.successMessage}</p>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
