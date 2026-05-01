import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import './ProjectsPage.css';

const COLORS = ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c','#2dd4bf'];
const getInitials = (name='') => name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
const getColor    = (name='') => ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c'][(name.charCodeAt(0)||0)%7];

function ProjectModal({ onClose, onSaved, existing }) {
  const isEdit = !!existing;
  const [form, setForm] = useState(existing || { name:'', description:'', priority:'medium', status:'active', startDate:'', endDate:'', color:'#7c6af7' });
  const [loading, setLoading] = useState(false);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = isEdit
        ? await api.put(`/projects/${existing.id}`, form)
        : await api.post('/projects', form);
      toast.success(isEdit ? 'Project updated' : 'Project created!');
      onSaved(data.data);
    } catch(err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{isEdit ? 'Edit Project' : 'New Project'}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="form-group">
            <label className="form-label">Project Name *</label>
            <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="e.g. Website Redesign" required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" name="description" value={form.description} onChange={handle} placeholder="What's this project about?" />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" name="priority" value={form.priority} onChange={handle}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" name="status" value={form.status} onChange={handle}>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input className="form-input" type="date" name="startDate" value={form.startDate} onChange={handle} />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input className="form-input" type="date" name="endDate" value={form.endDate} onChange={handle} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Color</label>
            <div className="color-picker">
              {COLORS.map(c => (
                <button type="button" key={c}
                  className={`color-swatch ${form.color === c ? 'selected' : ''}`}
                  style={{ background: c }}
                  onClick={() => setForm(f => ({ ...f, color: c }))}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-12" style={{ justifyContent:'flex-end', marginTop:8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Update' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProjectCard({ project, onEdit, onDelete, isAdmin }) {
  const pct = project.taskCount > 0 ? Math.round((project.completedCount / project.taskCount) * 100) : 0;

  return (
    <div className="project-card card card-hover animate-in">
      <div className="project-card-top">
        <div className="project-color-bar" style={{ background: project.color }} />
        <div className="project-card-actions">
          {isAdmin && <>
            <button className="btn btn-ghost btn-sm" onClick={() => onEdit(project)}>✏</button>
            <button className="btn btn-ghost btn-sm" style={{ color:'var(--red)' }} onClick={() => onDelete(project.id)}>🗑</button>
          </>}
        </div>
      </div>

      <Link to={`/projects/${project.id}`} className="project-card-link">
        <h3 className="project-name">{project.name}</h3>
        <p className="project-desc">{project.description || 'No description provided.'}</p>
      </Link>

      <div className="project-meta">
        <span className={`badge badge-${project.status}`}>{project.status.replace('_',' ')}</span>
        <span className={`badge badge-${project.priority}`}>{project.priority}</span>
      </div>

      <div className="project-progress">
        <div className="progress-header">
          <span>Progress</span>
          <span>{pct}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width:`${pct}%`, background: project.color }} />
        </div>
        <div className="progress-counts">{project.completedCount}/{project.taskCount} tasks done</div>
      </div>

      <div className="project-footer">
        <div className="member-stack">
          {project.members?.slice(0,4).map((m,i) => (
            <div key={m.id} className="avatar avatar-sm member-avatar"
              style={{ background: getColor(m.name), color:'#fff', zIndex: 10-i, marginLeft: i>0?-8:0 }}>
              {getInitials(m.name)}
            </div>
          ))}
          {project.members?.length > 4 && (
            <div className="avatar avatar-sm member-avatar" style={{ background:'var(--bg-hover)', color:'var(--text-muted)', marginLeft:-8 }}>
              +{project.members.length - 4}
            </div>
          )}
        </div>
        {project.endDate && (
          <span className="project-due">Due {new Date(project.endDate).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span>
        )}
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [editing,  setEditing]  = useState(null);
  const { isAdmin } = useAuth();

  const load = () => {
    setLoading(true);
    api.get('/projects').then(r => { setProjects(r.data.data); setLoading(false); });
  };
  useEffect(load, []);

  const handleSaved = (p) => {
    setProjects(prev => editing ? prev.map(x => x.id===p.id?p:x) : [p,...prev]);
    setModal(false); setEditing(null);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this project? This will also delete all its tasks.')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects(prev => prev.filter(p => p.id !== id));
      toast.success('Project deleted');
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-block">
          <h1>Projects</h1>
          <p>{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => { setEditing(null); setModal(true); }}>
            + New Project
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', paddingTop:60 }}><div className="spinner" /></div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">◈</div>
          <h3>No projects yet</h3>
          <p>{isAdmin ? 'Create your first project to get started.' : "You haven't been added to any projects yet."}</p>
          {isAdmin && <button className="btn btn-primary" onClick={() => setModal(true)}>Create Project</button>}
        </div>
      ) : (
        <div className="grid-3">
          {projects.map(p => (
            <ProjectCard key={p.id} project={p} onEdit={e => { setEditing(e); setModal(true); }} onDelete={handleDelete} isAdmin={isAdmin} />
          ))}
        </div>
      )}

      {modal && <ProjectModal onClose={() => { setModal(false); setEditing(null); }} onSaved={handleSaved} existing={editing} />}
    </div>
  );
}
