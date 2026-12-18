const express = require('express');
const healthRoutes = require('./healthRoutes');
const allocatorRoutes = require('./allocatorRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const hospitalRoutes = require('./hospitalRoutes');
const inventoryRoutes = require('./inventoryRoutes');
const requestRoutes = require('./requestRoutes');
const analyticsRoutes = require('./analyticsRoutes');
const { getRoute, getMatrix } = require('../controllers/routingController');
const { getHmsStatus, syncHmsFeed } = require('../controllers/hmsController');
const {
  getAdminOverview,
  updateAdminSettings,
  resetNetworkData,
  getNotifications,
  markAllNotificationsRead,
  streamEvents
} = require('../controllers/adminController');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/hospitals', hospitalRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/requests', requestRoutes);
router.use('/analytics', analyticsRoutes);

// Routing (Google Maps / OSRM / road graph)
router.get('/routing/route', getRoute);
router.get('/routing/matrix', getMatrix);

// HMS live integration feed
router.get('/hms/status', getHmsStatus);
router.post('/hms/sync', syncHmsFeed);

// Admin, Notifications & Real-time SSE events
router.get('/admin/overview', getAdminOverview);
router.put('/admin/settings', updateAdminSettings);
router.post('/admin/reset', resetNetworkData);
router.get('/notifications', getNotifications);
router.post('/notifications/read-all', markAllNotificationsRead);
router.get('/events', streamEvents);

router.use('/', allocatorRoutes);

module.exports = router;
