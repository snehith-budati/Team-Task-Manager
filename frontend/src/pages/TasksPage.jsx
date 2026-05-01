import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import './TasksPage.css';

const getInitials = (name='') => name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
const getColor    = (name='') => ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c'][(name.charCodeAt(0)||0)%7];

const STATUS_OPTIONS   = ['','todo','in_progress','in_review','done'];
const PRIORITY_OPTIONS = ['','low','medium','high','critical'];

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks,    setTasks]    = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState({ status:'', priority:'', projectId:'', assigneeId:'' });
  const [search,   setSearch]   = useState('');
  const [editTask, setEditTask] = useState(null);
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/tasks'), api.get('/projects')]).then(([t,p]) => {
      setTasks(t.data.data);
      setProjects(p.data.data);
      setLoading(false);
    });
  }, []);

  const handleFilter = (e) => setFilter(f=>({...f,[e.target.name]:e.target.value}));

  const handleStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.put(`/tasks/${taskId}`, { status });
      setTasks(prev => prev.map(t => t.id===taskId ? data.data : t));
    } catch { toast.error('Failed to update'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(prev => prev.filter(t => t.id!==id));
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = Object.fromEntries(form.entries());
    try {
      const { data } = await api.put(`/tasks/${editTask.id}`, payload);
      setTasks(prev => prev.map(t => t.id===editTask.id ? data.data : t));
      toast.success('Task updated');
      setShowEdit(false);
    } catch { toast.error('Failed'); }
  };

  const filtered = tasks.filter(t => {
    if (filter.status    && t.status    !== filter.status)    return false;
    if (filter.priority  && t.priority  !== filter.priority)  return false;
    if (filter.projectId && t.projectId !== filter.projectId) return false;
    if (filter.assigneeId && t.assigneeId !== filter.assigneeId) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const grouped = {};
  filtered.forEach(t => { if (!grouped[t.status]) grouped[t.status]=[]; grouped[t.status].push(t); });
  const STATUS_ORDER = ['todo','in_progress','in_review','done'];

  if (loading) return <div className="loading-screen"><div className="spinner"/></div>;

  return (
    <div className="tasks-page animate-in">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Tasks</h1>
          <p>{filtered.length} task{filtered.length!==1?'s':''} shown</p>
        </div>
      </div>

      {/* Filters */}
      <div className="tasks-filters card">
        <input className="form-input" placeholder="🔍 Search tasks…" value={search}
          onChange={e=>setSearch(e.target.value)} style={{flex:1,minWidth:200}} />
        <select className="form-select" name="status" value={filter.status} onChange={handleFilter}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.filter(Boolean).map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
        </select>
        <select className="form-select" name="priority" value={filter.priority} onChange={handleFilter}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.filter(Boolean).map(p=><option key={p} value={p}>{p}</option>)}
        </select>
        <select className="form-select" name="projectId" value={filter.projectId} onChange={handleFilter}>
          <option value="">All Projects</option>
          {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="form-select" name="assigneeId" value={filter.assigneeId} onChange={handleFilter}>
          <option value="">All Assignees</option>
          <option value={user.id}>My Tasks</option>
        </select>
        {(filter.status||filter.priority||filter.projectId||filter.assigneeId||search) && (
          <button className="btn btn-ghost btn-sm" onClick={()=>{setFilter({status:'',priority:'',projectId:'',assigneeId:''});setSearch('');}}>✕ Clear</button>
        )}
      </div>

      {/* Task groups */}
      {filtered.length===0 ? (
        <div className="empty-state" style={{marginTop:40}}>
          <div className="empty-state-icon">✦</div>
          <h3>No tasks found</h3>
          <p>Try adjusting your filters.</p>
        </div>
      ) : (
        <div className="tasks-groups">
          {STATUS_ORDER.filter(s=>grouped[s]?.length>0).map(status=>(
            <div key={status} className="task-group">
              <div className="task-group-header">
                <span className={`badge badge-${status}`}>{status.replace('_',' ')}</span>
                <span className="task-group-count">{grouped[status].length}</span>
              </div>
              <div className="task-rows-list card" style={{padding:0,overflow:'hidden'}}>
                {grouped[status].map((task,i)=>{
                  const isOverdue = task.dueDate && task.status!=='done' && new Date(task.dueDate)<new Date();
                  return (
                    <div key={task.id} className={`task-list-row ${i>0?'bordered':''}`}>
                      <div className="task-list-left">
                        <div className="task-color-bar" style={{background:task.project?.color||'#7c6af7'}}/>
                        <div>
                          <div className="task-list-title">{task.title}</div>
                          <div className="task-list-project">{task.project?.name}</div>
                        </div>
                      </div>
                      <div className="task-list-right">
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        {task.assignee && (
                          <div className="flex items-center gap-8">
                            <div className="avatar avatar-sm" style={{background:getColor(task.assignee.name),color:'#fff'}}>
                              {getInitials(task.assignee.name)}
                            </div>
                            <span style={{fontSize:13,color:'var(--text-secondary)'}}>{task.assignee.name.split(' ')[0]}</span>
                          </div>
                        )}
                        {task.dueDate && (
                          <span className={`task-list-due ${isOverdue?'overdue':''}`}>
                            {isOverdue?'⚠ ':''}{new Date(task.dueDate).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
                          </span>
                        )}
                        <select className="task-status-mini" value={task.status} onChange={e=>handleStatusChange(task.id,e.target.value)}>
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="in_review">In Review</option>
                          <option value="done">Done</option>
                        </select>
                        <button className="btn btn-ghost btn-sm" onClick={()=>{setEditTask(task);setShowEdit(true);}}>✏</button>
                        <button className="btn btn-ghost btn-sm" style={{color:'var(--red)'}} onClick={()=>handleDelete(task.id)}>🗑</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit modal */}
      {showEdit && editTask && (
        <div className="modal-overlay" onClick={()=>setShowEdit(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={()=>setShowEdit(false)}>×</button>
            </div>
            <form onSubmit={handleSave} style={{display:'flex',flexDirection:'column',gap:16}}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" name="title" defaultValue={editTask.title} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" name="description" defaultValue={editTask.description}/>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" name="status" defaultValue={editTask.status}>
                    <option value="todo">To Do</option><option value="in_progress">In Progress</option>
                    <option value="in_review">In Review</option><option value="done">Done</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" name="priority" defaultValue={editTask.priority}>
                    <option value="low">Low</option><option value="medium">Medium</option>
                    <option value="high">High</option><option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" name="dueDate" defaultValue={editTask.dueDate}/>
              </div>
              <div className="flex gap-12" style={{justifyContent:'flex-end'}}>
                <button type="button" className="btn btn-secondary" onClick={()=>setShowEdit(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
