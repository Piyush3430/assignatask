import React, { useState } from 'react';
import { tasks as tasksApi } from '../api/client';
import './Modal.css';

export default function ManagerTaskModal({ onClose, onCreated, developers, testers }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [developerId, setDeveloperId] = useState(developers[0]?._id || '');
  const [testerId, setTesterId] = useState(testers[0]?._id || '');
  const [deadline, setDeadline] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addSubtask = () => {
    const t = subtaskInput.trim();
    if (t) {
      setSubtasks((p) => [...p, { title: t }]);
      setSubtaskInput('');
    }
  };

  const removeSubtask = (i) => setSubtasks((p) => p.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await tasksApi.create({
        title,
        description,
        developerId: developerId || undefined,
        testerId: testerId || undefined,
        deadline: deadline || undefined,
        subtasks
      });
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const canCreate = developers.length > 0 && testers.length > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Task</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        {!canCreate ? (
          <p className="modal-hint">Add at least one developer and one tester under Employees first.</p>
        ) : null}
        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}
          <div className="form-group">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Task title" />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" rows={2} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Developer</label>
              <select value={developerId} onChange={(e) => setDeveloperId(e.target.value)} required>
                {developers.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Tester</label>
              <select value={testerId} onChange={(e) => setTesterId(e.target.value)} required>
                {testers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Deadline</label>
            <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Subtasks</label>
            <div className="subtask-add">
              <input value={subtaskInput} onChange={(e) => setSubtaskInput(e.target.value)} placeholder="Add subtask" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={addSubtask}>Add</button>
            </div>
            <ul className="subtask-list">
              {subtasks.map((s, i) => (
                <li key={i}>
                  <span>{s.title}</span>
                  <button type="button" className="btn-remove" onClick={() => removeSubtask(i)}>&times;</button>
                </li>
              ))}
            </ul>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || !canCreate}>{loading ? 'Creating...' : 'Create Task'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
