import { Router } from 'express';
import {
  getMyNotes,
  getAllNotes,
  getNote,
  createNote,
  updateNote,
  deleteNote,
} from '../controllers/noteController.js';
import { protect, authorize } from '../middleware/auth.js';
import validateId from '../middleware/validateId.js';

const router = Router();

router.use(protect);

router.route('/').get(getMyNotes).post(createNote);
router.get('/all', authorize('admin'), getAllNotes); // must be before "/:id"
router.route('/:id').all(validateId).get(getNote).patch(updateNote).delete(deleteNote);

export default router;
