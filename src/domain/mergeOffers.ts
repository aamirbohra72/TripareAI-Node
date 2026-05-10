import type { MergedHotelOffer, SupplierHotel, SupplierName } from './types';

function normalizeHotelName(name: string): string {
  return name.trim().toLowerCase();
}

function filterByCity(hotels: SupplierHotel[], city: string): SupplierHotel[] {
  const c = city.trim().toLowerCase();
  return hotels.filter((h) => h.city.trim().toLowerCase() === c);
}

/**
 * Deterministic merge: dedupe by hotel name; cheaper price wins; ties keep Supplier A.
 */
export function mergeOffers(
  supplierA: SupplierHotel[],
  supplierB: SupplierHotel[],
  city: string,
): MergedHotelOffer[] {
  const listA = filterByCity(supplierA, city);
  const listB = filterByCity(supplierB, city);

  const best = new Map<
    string,
    { hotel: SupplierHotel; supplier: SupplierName }
  >();

  for (const hotel of listA) {
    const key = normalizeHotelName(hotel.name);
    best.set(key, { hotel, supplier: 'Supplier A' });
  }

  for (const hotel of listB) {
    const key = normalizeHotelName(hotel.name);
    const existing = best.get(key);
    if (!existing) {
      best.set(key, { hotel, supplier: 'Supplier B' });
      continue;
    }
    if (hotel.price < existing.hotel.price) {
      best.set(key, { hotel, supplier: 'Supplier B' });
    }
  }

  return Array.from(best.values()).map(({ hotel, supplier }) => ({
    name: hotel.name,
    price: hotel.price,
    supplier,
    commissionPct: hotel.commissionPct,
  }));
}
