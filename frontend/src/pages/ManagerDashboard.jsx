import React, { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { tasks as tasksApi, users as usersApi } from '../api/client';
import ProgressBar from '../components/ProgressBar';
import StatusBadge from '../components/StatusBadge';
import ManagerTaskModal from '../components/ManagerTaskModal';
import './ManagerDashboard.css';

export default function ManagerDashboard() {
  const [stats, setStats] = useState({ total: 0, assigned: 0, inProgress: 0, testing: 0, bugFound: 0, completed: 0 });
  const [taskList, setTaskList] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [testers, setTesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [employeesOpen, setEmployeesOpen] = useState(false);
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '', password: '', role: 'developer' });
  const [employeeError, setEmployeeError] = useState('');
  const socket = useSocket();

  const fetchStats = useCallback(() => tasksApi.stats().then(setStats).catch(console.error), []);
  const fetchTasks = useCallback(() => tasksApi.list().then(setTaskList).catch(console.error), []);
  const fetchUsers = useCallback(() => {
    usersApi.developers().then(setDevelopers).catch(console.error);
    usersApi.testers().then(setTesters).catch(console.error);
  }, []);

  useEffect(() => {
    Promise.all([fetchStats(), fetchTasks(), fetchUsers()]).finally(() => setLoading(false));
  }, [fetchStats, fetchTasks, fetchUsers]);

  useEffect(() => {
    if (!socket) return;
    socket.on('taskProgress', (data) => {
      setTaskList((prev) => prev.map((t) => t._id === data.taskId ? { ...t, progress: data.progress } : t));
    });
    socket.on('taskUpdated', (task) => {
      setTaskList((prev) => prev.map((t) => t._id === task._id ? task : t));
      fetchStats();
    });
    socket.on('tasksListUpdated', () => {
      fetchTasks();
      fetchStats();
    });
    return () => {
      socket.off('taskProgress');
      socket.off('taskUpdated');
      socket.off('tasksListUpdated');
    };
  }, [socket, fetchStats, fetchTasks]);

  const handleTaskCreated = () => {
    setModalOpen(false);
    fetchTasks();
    fetchStats();
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setEmployeeError('');
    try {
      await usersApi.add(newEmployee);
      setNewEmployee({ name: '', email: '', password: '', role: 'developer' });
      fetchUsers();
    } catch (err) {
      setEmployeeError(err.message);
    }
  };

  if (loading) return <div className="dashboard-loading">Loading...</div>;

  return (
    <div className="manager-dash animate-fade-in">
      <div className="dash-header">
        <h1>Manager Dashboard</h1>
        <div className="dash-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setEmployeesOpen(!employeesOpen)}>
            Employees
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            + New Task
          </button>
        </div>
      </div>

      {employeesOpen && (
        <section className="card employees-card animate-fade-in">
          <h2>Employee Management</h2>
          <form onSubmit={handleAddEmployee} className="add-employee-form">
            {employeeError && <div className="form-error">{employeeError}</div>}
            <input placeholder="Name" value={newEmployee.name} onChange={(e) => setNewEmployee((p) => ({ ...p, name: e.target.value }))} required />
            <input type="email" placeholder="Email" value={newEmployee.email} onChange={(e) => setNewEmployee((p) => ({ ...p, email: e.target.value }))} required />
            <input type="password" placeholder="Password" value={newEmployee.password} onChange={(e) => setNewEmployee((p) => ({ ...p, password: e.target.value }))} required minLength={6} />
            <select value={newEmployee.role} onChange={(e) => setNewEmployee((p) => ({ ...p, role: e.target.value }))}>
              <option value="developer">Developer</option>
              <option value="tester">Tester</option>
            </select>
            <button type="submit" className="btn btn-primary">Add Employee</button>
          </form>
          <div className="employees-grid">
            <div>
              <h3>Developers</h3>
              <ul>{developers.map((d) => <li key={d._id}>{d.name} ({d.email})</li>)}</ul>
            </div>
            <div>
              <h3>Testers</h3>
              <ul>{testers.map((t) => <li key={t._id}>{t.name} ({t.email})</li>)}</ul>
            </div>
          </div>
        </section>
      )}

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total Tasks</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.assigned}</span>
          <span className="stat-label">Assigned</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.inProgress}</span>
          <span className="stat-label">In Progress</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.testing}</span>
          <span className="stat-label">Testing</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.bugFound}</span>
          <span className="stat-label">Bug Found</span>
        </div>
        <div className="stat-card stat-completed">
          <span className="stat-value">{stats.completed}</span>
          <span className="stat-label">Completed</span>
        </div>
      </section>

      <section className="card">
        <h2>All Tasks</h2>
        <div className="task-list">
          {taskList.length === 0 ? (
            <p className="empty-msg">No tasks yet. Create one to get started.</p>
          ) : (
            taskList.map((task, i) => (
              <div key={task._id} className="task-card animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="task-card-main">
                  <div>
                    <h3>{task.title}</h3>
                    <p className="task-meta">
                      Dev: {task.developerId?.name} · Tester: {task.testerId?.name}
                      {task.deadline && ` · Due ${new Date(task.deadline).toLocaleDateString()}`}
                    </p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
                <ProgressBar value={task.progress} />
              </div>
            ))
          )}
        </div>
      </section>

      {modalOpen && <ManagerTaskModal onClose={() => setModalOpen(false)} onCreated={handleTaskCreated} developers={developers} testers={testers} />}
    </div>
  );
}
