const express = require('express');
const { getAnalytics } = require('../controllers/analyticsController');
const { getForecast } = require('../controllers/forecastController');

const router = express.Router();

router.get('/', getAnalytics);
router.get('/forecast', getForecast);
router.post('/forecast/refresh', getForecast);

module.exports = router;
