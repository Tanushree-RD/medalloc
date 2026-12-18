const { hospitals, addRegisteredHospital } = require('../utils/dataStore');
const { pushNotification, broadcastEvent } = require('../services/eventBus');

function getHospitals(req, res) {
  try {
    return res.status(200).json({
      success: true,
      count: hospitals.length,
      data: hospitals
    });
  } catch (error) {
    console.error('[HospitalController] Error fetching hospitals:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve hospitals'
    });
  }
}

function getHospitalById(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const hospital = hospitals.find((h) => h.id === id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        error: `Hospital with ID ${id} not found`
      });
    }

    return res.status(200).json({
      success: true,
      data: hospital
    });
  } catch (error) {
    console.error('[HospitalController] Error fetching hospital:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve hospital details'
    });
  }
}

function registerHospital(req, res) {
  try {
    const payload = req.body || {};
    if (!payload.name || !String(payload.name).trim()) {
      return res.status(400).json({
        success: false,
        error: 'Hospital name is required.'
      });
    }

    const duplicate = hospitals.find(
      (h) => h.name.toLowerCase() === String(payload.name).trim().toLowerCase()
    );
    if (duplicate) {
      return res.status(200).json({
        success: true,
        alreadyExists: true,
        data: duplicate
      });
    }

    const { hospital, inventoryItems } = addRegisteredHospital(payload);

    pushNotification({
      type: 'info',
      title: `New Hospital Connected · ${hospital.shortName}`,
      message: `${hospital.name} (${hospital.location}) joined the network with ${hospital.icuBeds.available} ICU beds & blood bank stock.`,
      severity: 'success',
      audience: ['hospital', 'citizen'],
      targetPage: 'Hospitals'
    });
    broadcastEvent('state_updated', { reason: 'hospital_registered', hospitalId: hospital.id });

    return res.status(201).json({
      success: true,
      data: hospital,
      inventoryCount: inventoryItems.length
    });
  } catch (error) {
    console.error('[HospitalController] Error registering hospital:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to register hospital'
    });
  }
}

module.exports = {
  getHospitals,
  getHospitalById,
  registerHospital
};
