import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  listDrafts,
  getDraft,
  createDraft,
  updateDraft,
  deleteDraft,
  publishDraft,
} from '../controllers/draftController.js';

// Drafts are private: EVERY route needs a login, and each one only ever
// touches the logged-in user's own drafts (see findMyDraft).
const router = Router();
router.use(requireAuth);

router.get('/', listDrafts); // GET    /api/drafts              my drafts
router.post('/', createDraft); // POST   /api/drafts              save a new draft
router.get('/:id', getDraft); // GET    /api/drafts/:id          one of my drafts
router.patch('/:id', updateDraft); // PATCH  /api/drafts/:id          save changes
router.delete('/:id', deleteDraft); // DELETE /api/drafts/:id          delete it
router.post('/:id/publish', publishDraft); // POST /api/drafts/:id/publish  make it a post

export default router;
