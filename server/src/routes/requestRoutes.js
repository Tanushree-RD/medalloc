const express = require('express');
const {
  getRequests,
  createRequest,
  processRequest,
  allocateExistingRequest,
  completeRequest,
  cancelRequest
} = require('../controllers/requestController');

const router = express.Router();

router.get('/', getRequests);
router.post('/', createRequest);
router.post('/:id/process', processRequest);
router.post('/:id/allocate', allocateExistingRequest);
router.post('/:id/complete', completeRequest);
router.post('/:id/cancel', cancelRequest);

module.exports = router;
