import { Router } from 'express';
import * as ctrl from '../controllers/document.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { uploadDocuments } from '../middleware/upload.js';
import * as v from '../validators/document.validator.js';
import { idParam } from '../validators/common.js';

const router = Router();
router.use(protect);

router.get('/', v.listDocumentsRules, validate, ctrl.listDocuments);
router.post('/', uploadDocuments, v.uploadDocumentRules, validate, ctrl.uploadDocuments);
router.patch('/move', v.bulkMoveRules, validate, ctrl.bulkMoveDocuments);

router.get('/:id', idParam(), validate, ctrl.getDocument);
router.get('/:id/view', idParam(), validate, ctrl.viewDocument);
router.get('/:id/download', idParam(), validate, ctrl.downloadDocument);
router.get('/:id/preview', idParam(), validate, ctrl.previewDocument);
router.patch('/:id', v.renameDocumentRules, validate, ctrl.renameDocument);
router.patch('/:id/move', v.moveDocumentRules, validate, ctrl.moveDocument);
router.delete('/:id', idParam(), validate, ctrl.deleteDocument);

export default router;
