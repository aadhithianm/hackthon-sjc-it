const express = require('express');
const router = express.Router();
const donationController = require('../controllers/donationController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { feedbackSchema } = require('../validations/userValidation');

router.get('/history', auth, donationController.getDonationHistory);
router.get('/:id', auth, donationController.getDonationById);
router.post('/feedback', auth, validate(feedbackSchema), donationController.submitFeedback);

module.exports = router;
