const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { updateVerificationSchema } = require('../validations/userValidation');

router.get('/pending', auth, rbac('admin', 'hospital'), verificationController.getPendingVerifications);
router.put('/update', auth, rbac('admin', 'hospital'), validate(updateVerificationSchema), verificationController.updateVerification);
router.put('/document', auth, rbac('admin', 'hospital'), verificationController.verifyDocument);

module.exports = router;
