const express = require('express');
const { getHospitals, getHospitalById, registerHospital } = require('../controllers/hospitalController');

const router = express.Router();

// GET /api/hospitals
router.get('/', getHospitals);

// POST /api/hospitals (Register & connect a new hospital with stock)
router.post('/', registerHospital);

// GET /api/hospitals/:id
router.get('/:id', getHospitalById);

module.exports = router;
