const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

// All admin routes require auth + admin role
router.use(auth, rbac('admin'));

// Dashboard
router.get('/overview', adminController.getSystemOverview);

// User CRUD
router.get('/users', adminController.getAllUsers);
router.get('/users/:id', adminController.getUserById);
router.post('/users', adminController.createUser);
router.put('/users/:id', adminController.updateUser);
router.put('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);

// Hospital management
router.get('/hospitals', adminController.getHospitals);
router.put('/hospitals/:id/verify', adminController.updateHospitalVerification);

// Blood requests monitor
router.get('/requests', adminController.getAllRequests);

// Activity logs
router.get('/activity-logs', adminController.getActivityLogs);

module.exports = router;
