import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow, isPast, parseISO } from 'date-fns';
import './DashboardPage.css';

const AVATAR_COLORS = ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c'];
const getColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
const getInitials = (name = '') => name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();

const StatCard = ({ label, value, icon, color, sub }) => (
  <div className="stat-card card">
    <div className="stat-icon" style={{ background: `${color}20`, color }}>{icon}</div>
    <div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  </div>
);

const STATUS_COLORS = { todo:'#9898b8', in_progress:'#fbbf24', in_review:'#60a5fa', done:'#4ade80' };

export default function DashboardPage() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const { isAdmin }           = useAuth();

  useEffect(() => {
    api.get('/dashboard').then(r => { setData(r.data.data); setLoading(false); });
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!data)   return null;

  const { stats, myTasks, recentTasks, overdueList, teamStats } = data;

  const pieData = [
    { name: 'To Do',      value: stats.todoTasks,       color: STATUS_COLORS.todo },
    { name: 'In Progress',value: stats.inProgressTasks, color: STATUS_COLORS.in_progress },
    { name: 'In Review',  value: stats.inReviewTasks,   color: STATUS_COLORS.in_review },
    { name: 'Done',       value: stats.doneTasks,        color: STATUS_COLORS.done },
  ].filter(d => d.value > 0);

  const completionPct = stats.totalTasks > 0
    ? Math.round((stats.doneTasks / stats.totalTasks) * 100) : 0;

  return (
    <div className="dashboard animate-in">
      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard label="Total Tasks"    value={stats.totalTasks}    icon="✦" color="#7c6af7" sub={`${completionPct}% complete`} />
        <StatCard label="In Progress"    value={stats.inProgressTasks} icon="◎" color="#fbbf24" />
        <StatCard label="Active Projects"value={stats.activeProjects} icon="◈" color="#4ade80" sub={`of ${stats.totalProjects} total`} />
        <StatCard label="Overdue"        value={stats.overdueTasks}  icon="⚠" color="#f87171" sub={stats.overdueTasks > 0 ? 'Needs attention' : 'All on track'} />
      </div>

      <div className="dashboard-grid">
        {/* Task status chart */}
        <div className="card db-card-chart">
          <h3 className="db-section-title">Task Status</h3>
          {pieData.length > 0 ? (
            <>
              <div className="pie-wrapper">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                      dataKey="value" paddingAngle={3}>
                      {pieData.map((d, i) => <Cell key={i} fill={d.color} strokeWidth={0} />)}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:13 }}
                      formatter={(v, n) => [v, n]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pie-center">
                  <span className="pie-pct">{completionPct}%</span>
                  <span className="pie-lbl">done</span>
                </div>
              </div>
              <div className="pie-legend">
                {pieData.map(d => (
                  <div key={d.name} className="legend-item">
                    <span className="legend-dot" style={{ background: d.color }} />
                    <span>{d.name}</span>
                    <strong>{d.value}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <div className="empty-state-icon">📊</div>
              <h3>No tasks yet</h3>
            </div>
          )}
        </div>

        {/* My Tasks */}
        <div className="card db-card-tasks">
          <div className="db-section-header">
            <h3 className="db-section-title">My Open Tasks</h3>
            <Link to="/tasks" className="db-see-all">See all →</Link>
          </div>
          {myTasks.length === 0 ? (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <div className="empty-state-icon">🎯</div>
              <h3>No tasks assigned</h3>
            </div>
          ) : (
            <div className="task-list">
              {myTasks.map(t => (
                <div key={t.id} className="task-row">
                  <div className="task-row-dot" style={{ background: t.project?.color || '#7c6af7' }} />
                  <div className="task-row-info">
                    <span className="task-row-title">{t.title}</span>
                    <span className="task-row-project">{t.project?.name}</span>
                  </div>
                  <div className="task-row-meta">
                    <span className={`badge badge-${t.priority}`}>{t.priority}</span>
                    {t.dueDate && (
                      <span className={`task-due ${isPast(parseISO(t.dueDate)) ? 'overdue' : ''}`}>
                        {formatDistanceToNow(parseISO(t.dueDate), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overdue tasks */}
        {stats.overdueTasks > 0 && (
          <div className="card db-card-overdue">
            <div className="db-section-header">
              <h3 className="db-section-title" style={{ color: 'var(--red)' }}>⚠ Overdue Tasks</h3>
            </div>
            <div className="task-list">
              {overdueList.map(t => (
                <div key={t.id} className="task-row">
                  <div className="task-row-dot" style={{ background: 'var(--red)' }} />
                  <div className="task-row-info">
                    <span className="task-row-title">{t.title}</span>
                    <span className="task-row-project">{t.project?.name}</span>
                  </div>
                  <div className="task-row-meta">
                    {t.assignee && (
                      <div className="avatar avatar-sm" style={{ background: getColor(t.assignee.name), color:'#fff' }}>
                        {getInitials(t.assignee.name)}
                      </div>
                    )}
                    <span className="task-due overdue">{formatDistanceToNow(parseISO(t.dueDate), { addSuffix: true })}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent activity */}
        <div className="card db-card-recent">
          <div className="db-section-header">
            <h3 className="db-section-title">Recent Activity</h3>
          </div>
          {recentTasks.length === 0 ? (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <div className="empty-state-icon">📋</div>
              <h3>No activity yet</h3>
            </div>
          ) : (
            <div className="task-list">
              {recentTasks.map(t => (
                <div key={t.id} className="task-row">
                  <div className="task-row-dot" style={{ background: t.project?.color || '#7c6af7' }} />
                  <div className="task-row-info">
                    <span className="task-row-title">{t.title}</span>
                    <span className="task-row-project">{t.project?.name}</span>
                  </div>
                  <div className="task-row-meta">
                    <span className={`badge badge-${t.status}`}>{t.status.replace('_',' ')}</span>
                    {t.assignee && (
                      <div className="avatar avatar-sm" style={{ background: getColor(t.assignee.name), color:'#fff' }}>
                        {getInitials(t.assignee.name)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Team overview (admin only) */}
        {isAdmin && teamStats && (
          <div className="card db-card-team">
            <div className="db-section-header">
              <h3 className="db-section-title">Team Members</h3>
              <Link to="/team" className="db-see-all">Manage →</Link>
            </div>
            <div className="team-list">
              {teamStats.slice(0, 6).map(m => (
                <div key={m.id} className="team-member-row">
                  <div className="avatar avatar-sm" style={{ background: getColor(m.name), color:'#fff' }}>
                    {getInitials(m.name)}
                  </div>
                  <div className="team-member-info">
                    <span className="team-member-name">{m.name}</span>
                    <span className="team-member-email">{m.email}</span>
                  </div>
                  <span className={`badge badge-${m.role}`}>{m.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
