const { Op } = require('sequelize');
const { Task, Project, User, ProjectMember } = require('../models');

const canAccessProject = async (userId, projectId, userRole) => {
  if (userRole === 'admin') return true;
  const m = await ProjectMember.findOne({ where: { userId, projectId } });
  return !!m;
};

// GET /api/tasks?projectId=&status=&assigneeId=
exports.getTasks = async (req, res) => {
  try {
    const { projectId, status, priority, assigneeId } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;

    // Non-admins: only tasks in their projects
    if (req.user.role !== 'admin') {
      const memberships = await ProjectMember.findAll({ where: { userId: req.user.id }, attributes: ['projectId'] });
      const projectIds = memberships.map((m) => m.projectId);
      where.projectId = projectId ? (projectIds.includes(projectId) ? projectId : null) : { [Op.in]: projectIds };
    }

    const tasks = await Task.findAll({
      where,
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    res.json({ success: true, data: tasks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/tasks/:id
exports.getTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
      ],
    });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const access = await canAccessProject(req.user.id, task.projectId, req.user.role);
    if (!access) return res.status(403).json({ success: false, message: 'Access denied' });

    res.json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/tasks
exports.createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, projectId, assigneeId, tags, estimatedHours } = req.body;

    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const access = await canAccessProject(req.user.id, projectId, req.user.role);
    if (!access) return res.status(403).json({ success: false, message: 'Not a project member' });

    if (assigneeId) {
      const assigneeAccess = await canAccessProject(assigneeId, projectId, 'member');
      if (!assigneeAccess) return res.status(400).json({ success: false, message: 'Assignee not a project member' });
    }

    const task = await Task.create({
      title, description, status, priority, dueDate, projectId, assigneeId,
      creatorId: req.user.id, tags, estimatedHours,
    });

    const full = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
      ],
    });

    res.status(201).json({ success: true, data: full });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/tasks/:id
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const access = await canAccessProject(req.user.id, task.projectId, req.user.role);
    if (!access) return res.status(403).json({ success: false, message: 'Access denied' });

    const updates = req.body;
    if (updates.status === 'done' && task.status !== 'done') {
      updates.completedAt = new Date();
    } else if (updates.status && updates.status !== 'done') {
      updates.completedAt = null;
    }

    await task.update(updates);

    const full = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
      ],
    });

    res.json({ success: true, data: full });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    if (req.user.role !== 'admin' && task.creatorId !== req.user.id) {
      const m = await ProjectMember.findOne({ where: { userId: req.user.id, projectId: task.projectId } });
      if (!m || m.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Insufficient permissions' });
      }
    }

    await task.destroy();
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
