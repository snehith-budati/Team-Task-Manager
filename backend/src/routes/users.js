const router = require('express').Router();
const { authenticate, requireAdmin } = require('../middleware/auth');
const { getAllUsers, getUser, updateUser, deleteUser } = require('../controllers/userController');

router.use(authenticate);

router.get('/', requireAdmin, getAllUsers);
router.get('/:id', getUser);
router.put('/:id', updateUser);
router.delete('/:id', requireAdmin, deleteUser);

module.exports = router;
