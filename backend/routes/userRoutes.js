const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const { updateProfileSchema } = require('../validations/userValidation');

router.put('/profile', auth, validate(updateProfileSchema), userController.updateProfile);
router.post('/upload-document', auth, upload.single('document'), userController.uploadDocument);
router.put('/location', auth, userController.updateLocation);
router.put('/toggle-availability', auth, rbac('donor'), userController.toggleAvailability);
router.get('/donor/:id', auth, userController.getDonorProfile);

module.exports = router;
