const express = require('express');
const {
  getInventory,
  updateInventoryStock,
  addInventoryItem,
  deleteInventoryItem,
  updateBloodComponents
} = require('../controllers/inventoryController');

const router = express.Router();

router.get('/', getInventory);
router.post('/', addInventoryItem);
router.patch('/:id', updateInventoryStock);
router.delete('/:id', deleteInventoryItem);
router.post('/blood-components/:hospitalId', updateBloodComponents);

module.exports = router;
