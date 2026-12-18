const { notifications, persistStore } = require('../utils/dataStore');

const clients = new Set();

function registerSseClient(res) {
  clients.add(res);
  res.on('close', () => {
    clients.delete(res);
  });
}

function broadcastEvent(eventName, data) {
  const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of clients) {
    try {
      client.write(payload);
    } catch {
      clients.delete(client);
    }
  }
}

function pushNotification({
  type = 'info',
  title,
  message,
  severity = 'info',
  audience = ['hospital', 'blood_bank', 'admin'],
  citizenId = undefined,
  targetPage = undefined
}) {
  const item = {
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    title,
    message,
    timestamp: 'Just now',
    createdAt: Date.now(),
    read: false,
    severity,
    audience,
    citizenId,
    targetPage
  };
  notifications.unshift(item);
  if (notifications.length > 100) {
    notifications.length = 100;
  }
  persistStore();
  broadcastEvent('notification', item);
  return item;
}

module.exports = {
  registerSseClient,
  broadcastEvent,
  pushNotification
};
