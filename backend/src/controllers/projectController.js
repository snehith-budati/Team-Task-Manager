const { Op } = require('sequelize');
const { Project, ProjectMember, Task, User } = require('../models');

// GET /api/projects
exports.getAllProjects = async (req, res) => {
  try {
    const whereClause =
      req.user.role === 'admin'
        ? {}
        : {
            id: {
              [Op.in]: (
                await ProjectMember.findAll({ where: { userId: req.user.id }, attributes: ['projectId'] })
              ).map((m) => m.projectId),
            },
          };

    const projects = await Project.findAll({
      where: whereClause,
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email', 'avatar'] },
        {
          model: User,
          as: 'members',
          attributes: ['id', 'name', 'email', 'avatar'],
          through: { attributes: ['role'] },
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    // Attach task counts
    const projectsWithCounts = await Promise.all(
      projects.map(async (p) => {
        const tasks = await Task.findAll({ where: { projectId: p.id } });
        const done = tasks.filter((t) => t.status === 'done').length;
        return { ...p.toJSON(), taskCount: tasks.length, completedCount: done };
      })
    );

    res.json({ success: true, data: projectsWithCounts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/projects/:id
exports.getProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email', 'avatar'] },
        {
          model: User,
          as: 'members',
          attributes: ['id', 'name', 'email', 'avatar'],
          through: { attributes: ['role'] },
        },
        {
          model: Task,
          as: 'tasks',
          include: [
            { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatar'] },
            { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
          ],
        },
      ],
    });

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    // Check access
    if (req.user.role !== 'admin') {
      const member = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id } });
      if (!member) return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: project });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/projects
exports.createProject = async (req, res) => {
  try {
    const { name, description, status, priority, startDate, endDate, color } = req.body;
    const project = await Project.create({
      name, description, status, priority, startDate, endDate, color,
      ownerId: req.user.id,
    });

    // Creator is automatically an admin member
    await ProjectMember.create({ userId: req.user.id, projectId: project.id, role: 'admin' });

    const full = await Project.findByPk(project.id, {
      include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email', 'avatar'] }],
    });

    res.status(201).json({ success: true, data: full });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/projects/:id
exports.updateProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (req.user.role !== 'admin' && project.ownerId !== req.user.id) {
      const membership = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id } });
      if (!membership || membership.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Insufficient permissions' });
      }
    }

    await project.update(req.body);
    res.json({ success: true, data: project });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/projects/:id
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (req.user.role !== 'admin' && project.ownerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only owner or admin can delete' });
    }

    await project.destroy();
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/projects/:id/members
exports.addMember = async (req, res) => {
  try {
    const { userId, role } = req.body;
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const existing = await ProjectMember.findOne({ where: { projectId: project.id, userId } });
    if (existing) return res.status(409).json({ success: false, message: 'Already a member' });

    await ProjectMember.create({ projectId: project.id, userId, role: role || 'member' });
    res.status(201).json({ success: true, message: 'Member added' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/projects/:id/members/:userId
exports.removeMember = async (req, res) => {
  try {
    const { id: projectId, userId } = req.params;
    const membership = await ProjectMember.findOne({ where: { projectId, userId } });
    if (!membership) return res.status(404).json({ success: false, message: 'Member not found' });

    await membership.destroy();
    res.json({ success: true, message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
