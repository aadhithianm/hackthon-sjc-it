const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/dashboard', auth, reportController.getDashboardStats);
router.post('/generate', auth, rbac('admin', 'hospital'), reportController.generateReport);

module.exports = router;
