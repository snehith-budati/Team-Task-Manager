const { Op } = require('sequelize');
const { User, Task, Project, ProjectMember } = require('../models');
const { sequelize } = require('../models');

// GET /api/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const today = new Date().toISOString().split('T')[0];

    let projectIds;
    if (isAdmin) {
      const projects = await Project.findAll({ attributes: ['id'] });
      projectIds = projects.map((p) => p.id);
    } else {
      const memberships = await ProjectMember.findAll({ where: { userId }, attributes: ['projectId'] });
      projectIds = memberships.map((m) => m.projectId);
    }

    const taskWhere = { projectId: { [Op.in]: projectIds } };

    // Stats
    const totalTasks = await Task.count({ where: taskWhere });
    const todoTasks = await Task.count({ where: { ...taskWhere, status: 'todo' } });
    const inProgressTasks = await Task.count({ where: { ...taskWhere, status: 'in_progress' } });
    const inReviewTasks = await Task.count({ where: { ...taskWhere, status: 'in_review' } });
    const doneTasks = await Task.count({ where: { ...taskWhere, status: 'done' } });
    const overdueTasks = await Task.count({
      where: { ...taskWhere, dueDate: { [Op.lt]: today }, status: { [Op.ne]: 'done' } },
    });

    const totalProjects = projectIds.length;
    const activeProjects = await Project.count({
      where: { id: { [Op.in]: projectIds }, status: 'active' },
    });

    // My tasks (assigned to me)
    const myTasks = await Task.findAll({
      where: { assigneeId: userId, status: { [Op.ne]: 'done' } },
      include: [{ model: Project, as: 'project', attributes: ['id', 'name', 'color'] }],
      order: [['dueDate', 'ASC']],
      limit: 5,
    });

    // Recent tasks
    const recentTasks = await Task.findAll({
      where: taskWhere,
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'avatar'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
      ],
      order: [['updatedAt', 'DESC']],
      limit: 8,
    });

    // Overdue tasks list
    const overdueList = await Task.findAll({
      where: { ...taskWhere, dueDate: { [Op.lt]: today }, status: { [Op.ne]: 'done' } },
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'avatar'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
      ],
      order: [['dueDate', 'ASC']],
      limit: 5,
    });

    // Team members (admin only)
    let teamStats = null;
    if (isAdmin) {
      const members = await User.findAll({ attributes: ['id', 'name', 'email', 'role', 'avatar', 'isActive'] });
      teamStats = members;
    }

    res.json({
      success: true,
      data: {
        stats: { totalTasks, todoTasks, inProgressTasks, inReviewTasks, doneTasks, overdueTasks, totalProjects, activeProjects },
        myTasks,
        recentTasks,
        overdueList,
        teamStats,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
