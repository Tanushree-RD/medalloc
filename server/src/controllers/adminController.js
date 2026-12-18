const {
  hospitals,
  inventory,
  requests,
  allocationHistory,
  notifications,
  settings,
  persistStore,
  resetStore
} = require('../utils/dataStore');
const { getRoutingStatus } = require('../services/routingService');
const { getForecastingStatus } = require('../services/forecastingService');
const { isEngineBuilt } = require('../utils/engineBridge');
const { registerSseClient, broadcastEvent } = require('../services/eventBus');

function getAdminOverview(req, res) {
  const queuedCount = requests.filter((r) => r.allocationStatus === 'Queued').length;
  const criticalCount = requests.filter((r) => r.priority === 'Critical' && r.status !== 'Completed' && r.status !== 'Cancelled').length;
  const lowStockCount = inventory.filter((i) => i.stock <= i.minThreshold).length;

  return res.status(200).json({
    success: true,
    data: {
      settings,
      integrations: {
        cEngineBuilt: isEngineBuilt(),
        routing: getRoutingStatus(),
        forecasting: getForecastingStatus(),
        hmsConnectedCount: hospitals.filter((h) => h.hmsConnected).length
      },
      summary: {
        hospitals: hospitals.length,
        inventoryLines: inventory.length,
        lowStockCount,
        totalRequests: requests.length,
        queuedCount,
        criticalCount,
        allocationHistoryCount: allocationHistory.length
      },
      allocationHistory,
      notifications
    }
  });
}

function updateAdminSettings(req, res) {
  const { alpha, beta, allowCompatibleBlood, hmsAutoSync } = req.body || {};
  if (typeof alpha === 'number' && alpha >= 0) settings.alpha = alpha;
  if (typeof beta === 'number' && beta >= 0) settings.beta = beta;
  if (typeof allowCompatibleBlood === 'boolean') settings.allowCompatibleBlood = allowCompatibleBlood;
  if (typeof hmsAutoSync === 'boolean') settings.hmsAutoSync = hmsAutoSync;

  persistStore();
  broadcastEvent('state_updated', { reason: 'settings_updated' });
  return res.status(200).json({ success: true, data: settings });
}

function resetNetworkData(req, res) {
  const fresh = resetStore();
  broadcastEvent('state_updated', { reason: 'reset' });
  return res.status(200).json({ success: true, message: 'Network store reset to Mangaluru baseline', data: fresh });
}

function getNotifications(req, res) {
  return res.status(200).json({ success: true, data: notifications });
}

function markAllNotificationsRead(req, res) {
  notifications.forEach((n) => {
    n.read = true;
  });
  persistStore();
  return res.status(200).json({ success: true, data: notifications });
}

function streamEvents(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
  registerSseClient(res);
}

module.exports = {
  getAdminOverview,
  updateAdminSettings,
  resetNetworkData,
  getNotifications,
  markAllNotificationsRead,
  streamEvents
};
