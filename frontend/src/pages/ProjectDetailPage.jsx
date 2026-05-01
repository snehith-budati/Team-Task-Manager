import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import './ProjectDetailPage.css';

const getInitials = (name='') => name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
const getColor    = (name='') => ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c'][(name.charCodeAt(0)||0)%7];

const STATUS_COLS = [
  { key:'todo',        label:'To Do',      icon:'○' },
  { key:'in_progress', label:'In Progress', icon:'◎' },
  { key:'in_review',   label:'In Review',   icon:'◉' },
  { key:'done',        label:'Done',        icon:'●' },
];

function TaskModal({ project, onClose, onSaved, existing, members }) {
  const isEdit = !!existing;
  const [form, setForm] = useState(existing || { title:'', description:'', priority:'medium', status:'todo', dueDate:'', assigneeId:'', tags:'', estimatedHours:'' });
  const [loading, setLoading] = useState(false);
  const handle = e => setForm(f=>({...f,[e.target.name]:e.target.value}));

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const payload = { ...form, projectId: project.id,
        tags: form.tags ? form.tags.split(',').map(t=>t.trim()).filter(Boolean) : [],
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
        assigneeId: form.assigneeId || null,
      };
      const { data } = isEdit
        ? await api.put(`/tasks/${existing.id}`, payload)
        : await api.post('/tasks', payload);
      toast.success(isEdit ? 'Task updated' : 'Task created!');
      onSaved(data.data);
    } catch(err) { toast.error(err.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth:560 }} onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{isEdit?'Edit Task':'New Task'}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:16}}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" name="title" value={form.title} onChange={handle} placeholder="Task title" required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" name="description" value={form.description} onChange={handle} placeholder="Details..." />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" name="status" value={form.status} onChange={handle}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" name="priority" value={form.priority} onChange={handle}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select className="form-select" name="assigneeId" value={form.assigneeId} onChange={handle}>
                <option value="">Unassigned</option>
                {members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" name="dueDate" value={form.dueDate} onChange={handle} />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Est. Hours</label>
              <input className="form-input" type="number" name="estimatedHours" value={form.estimatedHours} onChange={handle} placeholder="e.g. 4" min="0" step="0.5" />
            </div>
            <div className="form-group">
              <label className="form-label">Tags (comma separated)</label>
              <input className="form-input" name="tags" value={Array.isArray(form.tags)?form.tags.join(', '):form.tags} onChange={handle} placeholder="frontend, bug, ui" />
            </div>
          </div>
          <div className="flex gap-12" style={{justifyContent:'flex-end',marginTop:4}}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading?'Saving…':isEdit?'Update':'Create Task'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MemberModal({ project, onClose, onAdded }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/users').then(r => {
      const memberIds = project.members?.map(m=>m.id)||[];
      setUsers(r.data.data.filter(u=>!memberIds.includes(u.id)));
    });
  }, []);

  const submit = async e => {
    e.preventDefault(); if (!selected) return;
    setLoading(true);
    try {
      await api.post(`/projects/${project.id}/members`, { userId: selected, role });
      toast.success('Member added'); onAdded();
    } catch(err) { toast.error(err.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{maxWidth:400}} onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Add Member</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:16}}>
          <div className="form-group">
            <label className="form-label">Select User</label>
            <select className="form-select" value={selected} onChange={e=>setSelected(e.target.value)} required>
              <option value="">-- Choose user --</option>
              {users.map(u=><option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Project Role</label>
            <select className="form-select" value={role} onChange={e=>setRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <div className="flex gap-12" style={{justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading?'Adding…':'Add Member'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const isOverdue = task.dueDate && task.status!=='done' && new Date(task.dueDate) < new Date();
  return (
    <div className="task-card">
      <div className="task-card-header">
        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
        <div className="task-card-actions">
          <button className="btn btn-ghost btn-sm" onClick={()=>onEdit(task)}>✏</button>
          <button className="btn btn-ghost btn-sm" style={{color:'var(--red)'}} onClick={()=>onDelete(task.id)}>🗑</button>
        </div>
      </div>
      <p className="task-card-title">{task.title}</p>
      {task.description && <p className="task-card-desc">{task.description}</p>}
      {task.tags?.length>0 && (
        <div className="task-tags">
          {task.tags.map(t=><span key={t} className="task-tag">{t}</span>)}
        </div>
      )}
      <div className="task-card-footer">
        {task.assignee ? (
          <div className="flex items-center gap-8">
            <div className="avatar avatar-sm" style={{background:getColor(task.assignee.name),color:'#fff'}}>
              {getInitials(task.assignee.name)}
            </div>
            <span style={{fontSize:12,color:'var(--text-muted)'}}>{task.assignee.name.split(' ')[0]}</span>
          </div>
        ) : <span style={{fontSize:12,color:'var(--text-muted)'}}>Unassigned</span>}
        {task.dueDate && (
          <span className={`task-card-due ${isOverdue?'overdue':''}`}>
            {isOverdue?'⚠ ':''}{new Date(task.dueDate).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
          </span>
        )}
      </div>
      <select className="task-status-select" value={task.status} onChange={e=>onStatusChange(task.id,e.target.value)}>
        <option value="todo">To Do</option>
        <option value="in_progress">In Progress</option>
        <option value="in_review">In Review</option>
        <option value="done">Done</option>
      </select>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taskModal, setTaskModal] = useState(false);
  const [memberModal, setMemberModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [activeTab, setActiveTab] = useState('board');

  const load = () => {
    setLoading(true);
    api.get(`/projects/${id}`).then(r=>{setProject(r.data.data);setLoading(false);})
      .catch(()=>{toast.error('Project not found');navigate('/projects');});
  };
  useEffect(load,[id]);

  const handleTaskSaved = (task) => {
    setProject(p=>({...p, tasks: editingTask ? p.tasks.map(t=>t.id===task.id?task:t) : [task,...p.tasks]}));
    setTaskModal(false); setEditingTask(null);
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setProject(p=>({...p, tasks: p.tasks.filter(t=>t.id!==taskId)}));
      toast.success('Task deleted');
    } catch { toast.error('Failed'); }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.put(`/tasks/${taskId}`, { status });
      setProject(p=>({...p, tasks: p.tasks.map(t=>t.id===taskId?data.data:t)}));
    } catch { toast.error('Failed to update status'); }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      setProject(p=>({...p, members: p.members.filter(m=>m.id!==userId)}));
      toast.success('Member removed');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner"/></div>;
  if (!project) return null;

  const tasks = project.tasks || [];
  const members = project.members || [];
  const isOwner = project.ownerId === user?.id;
  const canManage = isAdmin || isOwner;
  const totalTasks = tasks.length;
  const doneTasks  = tasks.filter(t=>t.status==='done').length;
  const pct = totalTasks>0?Math.round(doneTasks/totalTasks*100):0;

  return (
    <div className="project-detail animate-in">
      {/* Header */}
      <div className="pd-header">
        <div>
          <div className="pd-breadcrumb">
            <Link to="/projects">Projects</Link> / <span>{project.name}</span>
          </div>
          <h1 className="pd-title">
            <span className="pd-color-dot" style={{background:project.color}}/>
            {project.name}
          </h1>
          {project.description && <p className="pd-desc">{project.description}</p>}
          <div className="pd-badges">
            <span className={`badge badge-${project.status}`}>{project.status.replace('_',' ')}</span>
            <span className={`badge badge-${project.priority}`}>{project.priority}</span>
            <span style={{fontSize:13,color:'var(--text-muted)'}}>{totalTasks} tasks · {pct}% complete</span>
          </div>
        </div>
        <div className="pd-header-actions">
          {canManage && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={()=>setMemberModal(true)}>+ Member</button>
              <button className="btn btn-primary btn-sm" onClick={()=>{setEditingTask(null);setTaskModal(true);}}>+ Task</button>
            </>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="pd-progress-bar-wrap">
        <div className="pd-progress-bar">
          <div className="pd-progress-fill" style={{width:`${pct}%`,background:project.color}}/>
        </div>
      </div>

      {/* Tabs */}
      <div className="pd-tabs">
        {['board','list','members'].map(tab=>(
          <button key={tab} className={`pd-tab ${activeTab===tab?'active':''}`} onClick={()=>setActiveTab(tab)}>
            {tab==='board'?'⊞ Board':tab==='list'?'☰ List':'◉ Members'}
          </button>
        ))}
      </div>

      {/* BOARD VIEW */}
      {activeTab==='board' && (
        <div className="kanban-board">
          {STATUS_COLS.map(col=>{
            const colTasks = tasks.filter(t=>t.status===col.key);
            return (
              <div key={col.key} className="kanban-col">
                <div className="kanban-col-header">
                  <span className="kanban-col-icon">{col.icon}</span>
                  <span className="kanban-col-label">{col.label}</span>
                  <span className="kanban-col-count">{colTasks.length}</span>
                </div>
                <div className="kanban-tasks">
                  {colTasks.map(t=>(
                    <TaskCard key={t.id} task={t}
                      onEdit={t=>{setEditingTask(t);setTaskModal(true);}}
                      onDelete={handleDeleteTask}
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                  {colTasks.length===0 && (
                    <div className="kanban-empty">Drop tasks here</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIST VIEW */}
      {activeTab==='list' && (
        <div className="task-table-wrap card">
          {tasks.length===0 ? (
            <div className="empty-state"><div className="empty-state-icon">✦</div><h3>No tasks yet</h3>
              {canManage && <button className="btn btn-primary btn-sm" onClick={()=>setTaskModal(true)}>Create Task</button>}
            </div>
          ) : (
            <table className="task-table">
              <thead><tr>
                <th>Title</th><th>Status</th><th>Priority</th>
                <th>Assignee</th><th>Due Date</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {tasks.map(t=>(
                  <tr key={t.id} className="task-table-row">
                    <td className="task-table-title">{t.title}</td>
                    <td><span className={`badge badge-${t.status}`}>{t.status.replace('_',' ')}</span></td>
                    <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                    <td>{t.assignee?(
                      <div className="flex items-center gap-8">
                        <div className="avatar avatar-sm" style={{background:getColor(t.assignee.name),color:'#fff'}}>{getInitials(t.assignee.name)}</div>
                        <span style={{fontSize:13}}>{t.assignee.name}</span>
                      </div>
                    ):<span style={{color:'var(--text-muted)',fontSize:13}}>—</span>}</td>
                    <td style={{fontSize:13,color: t.dueDate&&new Date(t.dueDate)<new Date()&&t.status!=='done'?'var(--red)':'var(--text-muted)'}}>
                      {t.dueDate?new Date(t.dueDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—'}
                    </td>
                    <td>
                      <div className="flex gap-4">
                        <button className="btn btn-ghost btn-sm" onClick={()=>{setEditingTask(t);setTaskModal(true);}}>✏</button>
                        <button className="btn btn-ghost btn-sm" style={{color:'var(--red)'}} onClick={()=>handleDeleteTask(t.id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* MEMBERS VIEW */}
      {activeTab==='members' && (
        <div className="members-grid">
          {members.map(m=>(
            <div key={m.id} className="member-card card">
              <div className="avatar avatar-lg" style={{background:getColor(m.name),color:'#fff'}}>{getInitials(m.name)}</div>
              <div className="member-card-info">
                <span className="member-card-name">{m.name}</span>
                <span className="member-card-email">{m.email}</span>
                <span className={`badge badge-${m.ProjectMember?.role||'member'}`}>{m.ProjectMember?.role||'member'}</span>
              </div>
              {canManage && m.id!==project.ownerId && (
                <button className="btn btn-danger btn-sm member-remove" onClick={()=>handleRemoveMember(m.id)}>Remove</button>
              )}
            </div>
          ))}
        </div>
      )}

      {taskModal && (
        <TaskModal project={project} onClose={()=>{setTaskModal(false);setEditingTask(null);}}
          onSaved={handleTaskSaved} existing={editingTask} members={members} />
      )}
      {memberModal && (
        <MemberModal project={project} onClose={()=>setMemberModal(false)} onAdded={()=>{setMemberModal(false);load();}} />
      )}
    </div>
  );
}
