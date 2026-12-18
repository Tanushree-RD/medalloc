const { hospitals } = require('../utils/dataStore');
const { getRouteMetrics, getNetworkTravelMatrix, getRoutingStatus } = require('../services/routingService');

async function getRoute(req, res) {
  try {
    const originId = parseInt(req.query.originId || '1', 10);
    const destinationId = parseInt(req.query.destinationId || '2', 10);
    const origin = hospitals.find((h) => h.id === originId) || hospitals[0];
    const destination = hospitals.find((h) => h.id === destinationId) || hospitals[1] || hospitals[0];

    const route = await getRouteMetrics(origin, destination);
    return res.status(200).json({
      success: true,
      origin: { id: origin.id, name: origin.name, latitude: origin.latitude, longitude: origin.longitude },
      destination: {
        id: destination.id,
        name: destination.name,
        latitude: destination.latitude,
        longitude: destination.longitude
      },
      ...route
    });
  } catch (error) {
    console.error('[RoutingController] Error:', error);
    return res.status(500).json({ success: false, error: 'Failed to compute route' });
  }
}

async function getMatrix(req, res) {
  try {
    const originId = parseInt(req.query.originId || '1', 10);
    const origin = hospitals.find((h) => h.id === originId) || hospitals[0];
    const matrix = await getNetworkTravelMatrix(origin, hospitals);
    return res.status(200).json({
      success: true,
      origin: { id: origin.id, name: origin.name },
      status: getRoutingStatus(),
      data: matrix
    });
  } catch (error) {
    console.error('[RoutingController] Matrix error:', error);
    return res.status(500).json({ success: false, error: 'Failed to compute travel matrix' });
  }
}

module.exports = {
  getRoute,
  getMatrix
};
