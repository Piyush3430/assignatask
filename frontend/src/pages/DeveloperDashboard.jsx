import React, { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { tasks as tasksApi, subtasks as subtasksApi, bugReports as bugReportsApi } from '../api/client';
import ProgressBar from '../components/ProgressBar';
import StatusBadge from '../components/StatusBadge';
import './DeveloperDashboard.css';

export default function DeveloperDashboard() {
  const [taskList, setTaskList] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [subtasksByTask, setSubtasksByTask] = useState({});
  const [bugsByTask, setBugsByTask] = useState({});
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(null);
  const socket = useSocket();

  const fetchTasks = useCallback(() => tasksApi.list().then(setTaskList).catch(console.error), []);

  useEffect(() => {
    fetchTasks().finally(() => setLoading(false));
  }, [fetchTasks]);

  useEffect(() => {
    if (!socket) return;
    socket.on('taskProgress', (data) => {
      setTaskList((prev) => prev.map((t) => t._id === data.taskId ? { ...t, progress: data.progress } : t));
    });
    socket.on('taskUpdated', (task) => {
      setTaskList((prev) => prev.map((t) => t._id === task._id ? task : t));
    });
    socket.on('tasksListUpdated', fetchTasks);
    return () => {
      socket.off('taskProgress');
      socket.off('taskUpdated');
      socket.off('tasksListUpdated');
    };
  }, [socket, fetchTasks]);

  useEffect(() => {
    if (!expandedId) return;
    if (socket) socket.emit('joinTask', expandedId);
    subtasksApi.list(expandedId).then((list) => setSubtasksByTask((p) => ({ ...p, [expandedId]: list }))).catch(console.error);
    bugReportsApi.list(expandedId).then((list) => setBugsByTask((p) => ({ ...p, [expandedId]: list }))).catch(console.error);
    return () => { if (socket) socket.emit('leaveTask', expandedId); };
  }, [expandedId, socket]);

  const toggleSubtask = async (subtaskId, completed) => {
    try {
      await subtasksApi.toggle(subtaskId, completed);
      const list = subtasksByTask[expandedId] || [];
      setSubtasksByTask((p) => ({
        ...p,
        [expandedId]: list.map((s) => s._id === subtaskId ? { ...s, completed } : s)
      }));
      const task = taskList.find((t) => t._id === expandedId);
      if (task) {
        const updated = await tasksApi.get(expandedId);
        setTaskList((prev) => prev.map((t) => t._id === expandedId ? updated : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const sendToTester = async (taskId) => {
    setSending(taskId);
    try {
      await tasksApi.update(taskId, { status: 'testing' });
      fetchTasks();
      setExpandedId(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setSending(null);
    }
  };

  const handleResumeTask = async (taskId) => {
    setSending(taskId);
    try {
      await tasksApi.update(taskId, { status: 'in_progress' });
      fetchTasks();
    } catch (e) {
      alert(e.message);
    } finally {
      setSending(null);
    }
  };

  const managerSubtasks = (taskId) => (subtasksByTask[taskId] || []).filter((s) => s.createdBy === 'manager');
  const allManagerDone = (taskId) => {
    const list = managerSubtasks(taskId);
    return list.length > 0 && list.every((s) => s.completed);
  };

  if (loading) return <div className="dashboard-loading">Loading...</div>;

  return (
    <div className="developer-dash animate-fade-in">
      <h1>Developer Dashboard</h1>
      <p className="dash-desc">Your assigned tasks. Complete subtasks and send to tester when done.</p>

      <div className="task-list">
        {taskList.length === 0 ? (
          <p className="empty-msg">No tasks assigned to you.</p>
        ) : (
          taskList.map((task) => (
            <div key={task._id} className="task-card dev-task-card">
              <div className="task-card-main" onClick={() => setExpandedId(expandedId === task._id ? null : task._id)}>
                <div>
                  <h3>{task.title}</h3>
                  <p className="task-meta">Tester: {task.testerId?.name}</p>
                </div>
                <div className="task-card-right">
                  <ProgressBar value={task.progress} showLabel={true} />
                  <StatusBadge status={task.status} />
                  <span className="expand-icon">{expandedId === task._id ? '▼' : '▶'}</span>
                </div>
              </div>

              {expandedId === task._id && (
                <div className="task-expanded animate-fade-in">
                  {task.description && <p className="task-desc">{task.description}</p>}
                  <div className="subtasks-section">
                    <h4>Subtasks</h4>
                    <ul className="subtask-list">
                      {(subtasksByTask[task._id] || []).filter((s) => s.createdBy === 'manager').map((s) => (
                        <li key={s._id} className="subtask-item">
                          <label>
                            <input type="checkbox" checked={s.completed} onChange={() => toggleSubtask(s._id, !s.completed)} />
                            <span className={s.completed ? 'done' : ''}>{s.title}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    {task.status === 'bug_found' && (
                      <button type="button" className="btn btn-ghost" disabled={sending === task._id} onClick={() => handleResumeTask(task._id)}>
                        Resume task (back to In Progress)
                      </button>
                    )}
                    {(task.status === 'assigned' || task.status === 'in_progress') && (
                      <button type="button" className="btn btn-primary" disabled={!allManagerDone(task._id) || sending === task._id} onClick={() => sendToTester(task._id)}>
                        {sending === task._id ? 'Sending...' : 'Send to Tester'}
                      </button>
                    )}
                  </div>
                  {(bugsByTask[task._id] || []).length > 0 && (
                    <div className="bugs-section">
                      <h4>Bug reports</h4>
                      <ul className="bug-list">
                        {(bugsByTask[task._id] || []).map((b) => (
                          <li key={b._id} className="bug-item">
                            <strong>{b.testerId?.name}:</strong> {b.message}
                          </li>
                        ))}
                      </ul>
                    </div>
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
