import { Router } from 'express';
import { createPost } from '../controllers/postController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Reading a user's posts lives at GET /api/users/:id/posts (aggregation scenario 2).
router.post('/', protect, createPost);

export default router;
