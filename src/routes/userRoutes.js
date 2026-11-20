import { Router } from 'express';
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  groupUsersByInterests,
} from '../controllers/userController.js';
import { getUserPosts } from '../controllers/postController.js';
import { protect, authorize } from '../middleware/auth.js';
import validateId from '../middleware/validateId.js';

const router = Router();

// Every route below needs a valid JWT.
router.use(protect);

// Any logged-in user
router.get('/interests', groupUsersByInterests); // Aggregation scenario 1
router.get('/:id/posts', validateId, getUserPosts); // Aggregation scenario 2 ($lookup)

// Admin only: user management
router.use(authorize('admin'));
router.route('/').get(listUsers).post(createUser);
router.route('/:id').all(validateId).get(getUser).patch(updateUser).delete(deleteUser);

export default router;
