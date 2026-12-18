const { hospitals, inventory, requests } = require('../utils/dataStore');
const { generateForecasts, getForecastingStatus } = require('../services/forecastingService');

async function getForecast(req, res) {
  try {
    const forceRefresh = req.method === 'POST' || req.query.refresh === 'true';
    const forecast = await generateForecasts({ hospitals, inventory, requests }, forceRefresh);
    return res.status(200).json({
      success: true,
      status: getForecastingStatus(),
      data: forecast
    });
  } catch (error) {
    console.error('[ForecastController] Error:', error);
    return res.status(500).json({ success: false, error: 'Failed to generate demand forecast' });
  }
}

module.exports = {
  getForecast
};
