import { Router } from 'express';
import { config } from '../config';
import { MOCK_SUPPLIER_A, MOCK_SUPPLIER_B } from '../data/mockSuppliers';

const router = Router();

function filterByCity<T extends { city: string }>(
  rows: T[],
  cityParam: unknown,
): T[] {
  const city = String(cityParam ?? '')
    .trim()
    .toLowerCase();
  if (!city) {
    return [];
  }
  return rows.filter((r) => r.city.trim().toLowerCase() === city);
}

router.get('/supplierA/hotels', (req, res) => {
  if (config.FAIL_SUPPLIER_A) {
    res.status(503).json({ error: 'Supplier A unavailable' });
    return;
  }
  const data = filterByCity(MOCK_SUPPLIER_A, req.query.city);
  res.json(data);
});

router.get('/supplierB/hotels', (req, res) => {
  if (config.FAIL_SUPPLIER_B) {
    res.status(503).json({ error: 'Supplier B unavailable' });
    return;
  }
  const data = filterByCity(MOCK_SUPPLIER_B, req.query.city);
  res.json(data);
});

export const supplierMocksRouter = router;
