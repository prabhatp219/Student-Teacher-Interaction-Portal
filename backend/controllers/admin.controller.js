const Log = require('../models/Log');
const User = require('../models/User');
const bcrypt = require('bcrypt');
const logActivity = require('../utils/logActivity');

exports.getLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, actor, action, from, to, search } = req.query;
    const q = {};
    if (actor) q.actor = actor;
    if (action) q.action = action;
    if (search) {
      q.$or = [
        { action: { $regex: search, $options: 'i' } },
        { ip: { $regex: search, $options: 'i' } }
      ];
    }
    if (from || to) {
      q.createdAt = {};
      if (from) q.createdAt.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        q.createdAt.$lte = toDate;
      }
    }
    const skip = (Number(page) - 1) * Number(limit);
    const items = await Log.find(q)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('actor', 'name email role');
    const total = await Log.countDocuments(q);
    res.json({ data: items, total });
  } catch (err) {
    console.error('admin.getLogs', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// importUsers: accepts array of user objects in req.body.users
exports.importUsers = async (req, res) => {
  try {
    const { users } = req.body;
    if (!Array.isArray(users)) return res.status(400).json({ msg: 'users must be an array' });

    const created = [];
    for (const u of users) {
      if (!u.email || !u.name) continue;
      const exists = await User.findOne({ email: u.email });
      if (exists) continue;
      const pwd = u.password || Math.random().toString(36).slice(-8);
      const bcrypt = require('bcrypt');
      const passwordHash = await bcrypt.hash(pwd, 10);
      const newUser = await User.create({ name: u.name, email: u.email, passwordHash, role: u.role || 'student', department: u.department, meta: u.meta, isFirstLogin: true });
      created.push(newUser);
    }

    if (created.length > 0) {
      await logActivity({
        actor: req.user?.id,
        action: 'USERS_BULK_IMPORT',
        meta: { count: created.length },
        req
      });
    }

    res.json({ created: created.length });
  } catch (err) {
    console.error('admin.importUsers', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.getReports = async (req, res) => {
  try {
    const [users, logs, students, faculty] = await Promise.all([
      User.countDocuments(), Log.countDocuments(),
      User.countDocuments({ role: "student" }), User.countDocuments({ role: "faculty" }),
    ]);
    res.json({ users, logs, students, faculty });
  } catch (err) {
    console.error('admin.getReports', err);
    res.status(500).json({ msg: 'Server error' });
  }
};
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ msg: 'All fields required' });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      isFirstLogin: true
    });

    await logActivity({
      actor: req.user?.id,
      action: 'USER_CREATED',
      meta: { createdEmail: user.email, name: user.name, role: user.role },
      req
    });

    res.status(201).json({
      id: user._id,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    console.error('admin.createUser', err);
    res.status(500).json({ msg: 'Server error' });
  }
};
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-passwordHash') // never send password hashes
      .sort({ createdAt: 1 });

    res.json(users);
  } catch (err) {
    console.error('admin.getUsers', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    await logActivity({
      actor: req.user?.id,
      action: 'USER_DELETED',
      meta: { deletedUserId: user._id, email: user.email, name: user.name, role: user.role },
      req
    });

    res.json({ msg: 'User deleted' });
  } catch (err) {
    console.error('admin.deleteUser', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Toggles isActive: disables if active, enables if disabled
exports.toggleUserActive = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user.isActive = user.isActive === false ? true : false;
    await user.save();

    await logActivity({
      actor: req.user?.id,
      action: user.isActive ? 'USER_ENABLED' : 'USER_DISABLED',
      meta: { targetUserId: user._id, email: user.email, name: user.name },
      req
    });

    res.json({ msg: user.isActive ? 'User enabled' : 'User disabled', isActive: user.isActive });
  } catch (err) {
    console.error('admin.toggleUserActive', err);
    res.status(500).json({ msg: 'Server error' });
  }
};
