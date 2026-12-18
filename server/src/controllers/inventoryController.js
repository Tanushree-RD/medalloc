const { hospitals, inventory, deriveStatus, persistStore, BLOOD_GROUPS } = require('../utils/dataStore');
const { pushNotification, broadcastEvent } = require('../services/eventBus');

function getInventory(req, res) {
  try {
    const totalItems = inventory.reduce((acc, curr) => acc + curr.stock, 0);
    const lowStockCount = inventory.filter((i) => i.status === 'Low' || i.stock <= i.minThreshold).length;

    const categories = inventory.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.stock;
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      count: inventory.length,
      totalUnits: totalItems,
      lowStockCount,
      categories,
      lastUpdated: new Date().toISOString(),
      data: inventory
    });
  } catch (error) {
    console.error('[InventoryController] Error fetching inventory:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve inventory data'
    });
  }
}

function updateInventoryStock(req, res) {
  const { id } = req.params;
  const stock = Math.max(0, Number(req.body?.stock ?? 0));
  const item = inventory.find((i) => i.id === id);
  if (!item) {
    return res.status(404).json({ success: false, error: `Inventory item ${id} not found` });
  }

  item.stock = stock;
  item.status = deriveStatus(stock, item.minThreshold);
  item.lastUpdated = 'Just now';

  const hospital = hospitals.find((h) => h.id === item.hospitalId);
  if (hospital) {
    if (item.category === 'Blood') {
      const match = item.name.match(/(AB\+|AB-|A\+|A-|B\+|B-|O\+|O-)/);
      if (match) {
        hospital.bloodAvailability[match[0]] = stock;
      }
    } else if (item.category === 'ICU Beds') {
      hospital.icuBeds.available = stock;
      hospital.icuBeds.occupied = Math.max(0, hospital.icuBeds.total - stock);
    } else if (item.category === 'Oxygen' && hospital.equipment) {
      hospital.equipment.oxygenCylinders = stock;
    } else if (item.category === 'Equipment' && hospital.equipment) {
      hospital.equipment.ventilators = stock;
    }
  }

  if (stock <= item.minThreshold) {
    pushNotification({
      type: 'low_stock',
      title: `Low Stock: ${item.name}`,
      message: `${item.hospitalName}: Only ${stock} ${item.unit} remaining.`,
      severity: stock <= Math.floor(item.minThreshold / 2) ? 'critical' : 'warning',
      audience: ['hospital', 'blood_bank', 'admin'],
      targetPage: 'Inventory'
    });
  } else {
    pushNotification({
      type: 'inventory_updated',
      title: `Inventory Updated · ${item.name}`,
      message: `${item.hospitalName}: Stock updated to ${stock} ${item.unit}.`,
      severity: 'info',
      audience: ['hospital', 'admin'],
      targetPage: 'Inventory'
    });
  }

  persistStore();
  broadcastEvent('state_updated', { reason: 'inventory_updated', id });
  return res.status(200).json({ success: true, data: item });
}

function addInventoryItem(req, res) {
  const { hospitalId, hospitalName, category, name, stock, minThreshold, unit } = req.body || {};
  if (!name || !hospitalId) {
    return res.status(400).json({ success: false, error: 'hospitalId and name are required' });
  }
  const safeStock = Math.max(0, Number(stock) || 0);
  const safeMin = Math.max(1, Number(minThreshold) || 5);
  const newItem = {
    id: `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    hospitalId: Number(hospitalId),
    hospitalName: hospitalName || hospitals.find((h) => h.id === Number(hospitalId))?.name || 'Facility',
    category: category || 'Medicine',
    name: String(name).trim(),
    stock: safeStock,
    minThreshold: safeMin,
    maxCapacity: Math.max(safeStock, safeMin * 3),
    unit: unit || 'units',
    status: deriveStatus(safeStock, safeMin),
    lastUpdated: 'Just now'
  };

  inventory.unshift(newItem);
  persistStore();
  broadcastEvent('state_updated', { reason: 'inventory_added', id: newItem.id });
  return res.status(201).json({ success: true, data: newItem });
}

function deleteInventoryItem(req, res) {
  const idx = inventory.findIndex((i) => i.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'Inventory item not found' });
  }
  const [removed] = inventory.splice(idx, 1);
  persistStore();
  broadcastEvent('state_updated', { reason: 'inventory_deleted', id: removed.id });
  return res.status(200).json({ success: true, data: removed });
}

function updateBloodComponents(req, res) {
  const hospitalId = parseInt(req.params.hospitalId, 10);
  const { bloodGroup, components } = req.body || {};
  const hospital = hospitals.find((h) => h.id === hospitalId);
  if (!hospital) {
    return res.status(404).json({ success: false, error: `Hospital ${hospitalId} not found` });
  }
  if (!BLOOD_GROUPS.includes(bloodGroup) || !components) {
    return res.status(400).json({ success: false, error: 'Valid bloodGroup and components object required' });
  }

  hospital.bloodComponents = hospital.bloodComponents || {};
  hospital.bloodComponents[bloodGroup] = {
    'Whole Blood': Math.max(0, Number(components['Whole Blood'] ?? 0)),
    'Packed RBC': Math.max(0, Number(components['Packed RBC'] ?? 0)),
    'Platelets': Math.max(0, Number(components['Platelets'] ?? 0)),
    'Plasma': Math.max(0, Number(components['Plasma'] ?? 0))
  };

  const totalUnits = Object.values(hospital.bloodComponents[bloodGroup]).reduce((a, b) => a + b, 0);
  hospital.bloodAvailability[bloodGroup] = totalUnits;

  const invLine = inventory.find(
    (i) => i.hospitalId === hospitalId && i.category === 'Blood' && i.name.startsWith(bloodGroup)
  );
  if (invLine) {
    invLine.stock = totalUnits;
    invLine.status = deriveStatus(totalUnits, invLine.minThreshold);
    invLine.lastUpdated = 'Just now';
  }

  pushNotification({
    type: totalUnits <= 12 ? 'low_stock' : 'inventory_updated',
    title: `Blood Bank Update · ${hospital.shortName}`,
    message: `${bloodGroup} component stock reconciled (${totalUnits} total units).`,
    severity: totalUnits <= 6 ? 'critical' : totalUnits <= 12 ? 'warning' : 'info',
    audience: ['hospital', 'blood_bank', 'admin'],
    targetPage: 'Blood Bank Inventory'
  });

  persistStore();
  broadcastEvent('state_updated', { reason: 'blood_bank_updated', hospitalId, bloodGroup });
  return res.status(200).json({ success: true, data: hospital });
}

module.exports = {
  getInventory,
  updateInventoryStock,
  addInventoryItem,
  deleteInventoryItem,
  updateBloodComponents
};
