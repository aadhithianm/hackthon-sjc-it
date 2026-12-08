const express = require('express');
const router = express.Router();
const bloodRequestController = require('../controllers/bloodRequestController');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createRequestSchema, updateRequestStatusSchema } = require('../validations/requestValidation');

router.post('/', auth, rbac('requester', 'hospital', 'admin'), validate(createRequestSchema), bloodRequestController.createRequest);
router.post('/:id/accept', auth, rbac('donor'), bloodRequestController.acceptRequest);
router.put('/:id/status', auth, validate(updateRequestStatusSchema), bloodRequestController.updateRequestStatus);
router.get('/my-requests', auth, bloodRequestController.getMyRequests);
router.get('/donor-requests', auth, rbac('donor'), bloodRequestController.getDonorRequests);
router.get('/all', auth, rbac('admin', 'hospital'), bloodRequestController.getAllRequests);
router.get('/:id', auth, bloodRequestController.getRequestById);

module.exports = router;
