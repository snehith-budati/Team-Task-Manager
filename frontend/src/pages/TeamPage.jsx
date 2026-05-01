import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import './TeamPage.css';

const getInitials = (name='') => name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
const getColor    = (name='') => ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c'][(name.charCodeAt(0)||0)%7];

export default function TeamPage() {
  const { user: me, isAdmin } = useAuth();
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [editing, setEditing] = useState(null);
  const [saving,  setSaving]  = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/users').then(r=>{setUsers(r.data.data);setLoading(false);});
  };
  useEffect(load,[]);

  const handleToggleActive = async (u) => {
    try {
      await api.put(`/users/${u.id}`, { isActive: !u.isActive });
      setUsers(prev => prev.map(x => x.id===u.id ? {...x, isActive: !u.isActive} : x));
      toast.success(`User ${!u.isActive?'activated':'deactivated'}`);
    } catch { toast.error('Failed'); }
  };

  const handleRoleChange = async (u, role) => {
    try {
      await api.put(`/users/${u.id}`, { role });
      setUsers(prev => prev.map(x => x.id===u.id ? {...x, role} : x));
      toast.success('Role updated');
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (u) => {
    if (!confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      setUsers(prev => prev.filter(x => x.id!==u.id));
      toast.success('User deleted');
    } catch { toast.error('Failed'); }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault(); setSaving(true);
    const fd = new FormData(e.target);
    try {
      await api.put(`/users/${editing.id}`, Object.fromEntries(fd.entries()));
      load(); setEditing(null);
      toast.success('User updated');
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const admins  = filtered.filter(u=>u.role==='admin');
  const members = filtered.filter(u=>u.role==='member');

  if (loading) return <div className="loading-screen"><div className="spinner"/></div>;

  return (
    <div className="team-page animate-in">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Team Members</h1>
          <p>{users.length} member{users.length!==1?'s':''}</p>
        </div>
      </div>

      <input className="form-input" placeholder="🔍 Search members…" value={search}
        onChange={e=>setSearch(e.target.value)} style={{maxWidth:320,marginBottom:24}} />

      {/* Stats bar */}
      <div className="grid-4" style={{marginBottom:28}}>
        <div className="card stat-mini">
          <span className="stat-mini-num">{users.length}</span>
          <span className="stat-mini-lbl">Total Members</span>
        </div>
        <div className="card stat-mini">
          <span className="stat-mini-num" style={{color:'var(--accent-light)'}}>{users.filter(u=>u.role==='admin').length}</span>
          <span className="stat-mini-lbl">Admins</span>
        </div>
        <div className="card stat-mini">
          <span className="stat-mini-num" style={{color:'var(--text-secondary)'}}>{users.filter(u=>u.role==='member').length}</span>
          <span className="stat-mini-lbl">Members</span>
        </div>
        <div className="card stat-mini">
          <span className="stat-mini-num" style={{color:'var(--green)'}}>{users.filter(u=>u.isActive).length}</span>
          <span className="stat-mini-lbl">Active</span>
        </div>
      </div>

      {[{label:'Admins',list:admins},{label:'Members',list:members}].map(({label,list})=>
        list.length===0 ? null : (
          <div key={label} style={{marginBottom:32}}>
            <h3 style={{fontSize:14,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.06em',marginBottom:12}}>
              {label} · {list.length}
            </h3>
            <div className="team-grid">
              {list.map(u=>(
                <div key={u.id} className={`team-card card ${!u.isActive?'inactive':''}`}>
                  <div className="team-card-top">
                    <div className="avatar avatar-lg" style={{background:getColor(u.name),color:'#fff',opacity:u.isActive?1:0.5}}>
                      {getInitials(u.name)}
                    </div>
                    {!u.isActive && <span className="inactive-badge">Inactive</span>}
                  </div>
                  <div className="team-card-name">{u.name}</div>
                  <div className="team-card-email">{u.email}</div>
                  <div className="flex gap-8" style={{justifyContent:'center',marginTop:4}}>
                    <span className={`badge badge-${u.role}`}>{u.role}</span>
                  </div>
                  <div className="team-card-joined">
                    Joined {new Date(u.createdAt).toLocaleDateString('en-US',{month:'short',year:'numeric'})}
                  </div>

                  {isAdmin && u.id!==me.id && (
                    <div className="team-card-actions">
                      <select className="form-select" style={{fontSize:12,padding:'4px 8px'}}
                        value={u.role} onChange={e=>handleRoleChange(u,e.target.value)}>
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button className="btn btn-secondary btn-sm"
                        onClick={()=>handleToggleActive(u)}>
                        {u.isActive?'Deactivate':'Activate'}
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={()=>handleDelete(u)}>Delete</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {filtered.length===0 && (
        <div className="empty-state">
          <div className="empty-state-icon">◉</div>
          <h3>No members found</h3>
        </div>
      )}
    </div>
  );
}
