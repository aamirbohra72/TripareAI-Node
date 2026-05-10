import type { SupplierHotel } from '../domain/types';

/** Overlapping names between A and B for Delhi; empty city for negative tests. */
export const MOCK_SUPPLIER_A: SupplierHotel[] = [
  {
    hotelId: 'a1',
    name: 'Holtin',
    price: 6000,
    city: 'delhi',
    commissionPct: 10,
  },
  {
    hotelId: 'a2',
    name: 'Radison',
    price: 5900,
    city: 'delhi',
    commissionPct: 13,
  },
  {
    hotelId: 'a3',
    name: 'Grand Plaza',
    price: 7200,
    city: 'delhi',
    commissionPct: 15,
  },
  {
    hotelId: 'a4',
    name: 'Solo Inn',
    price: 4100,
    city: 'delhi',
    commissionPct: 8,
  },
  {
    hotelId: 'a5',
    name: 'Only A Hotel',
    price: 3300,
    city: 'delhi',
    commissionPct: 12,
  },
];

export const MOCK_SUPPLIER_B: SupplierHotel[] = [
  {
    hotelId: 'b1',
    name: 'Holtin',
    price: 5340,
    city: 'delhi',
    commissionPct: 20,
  },
  {
    hotelId: 'b2',
    name: 'Radison',
    price: 6200,
    city: 'delhi',
    commissionPct: 11,
  },
  {
    hotelId: 'b3',
    name: 'Grand Plaza',
    price: 7100,
    city: 'delhi',
    commissionPct: 14,
  },
  {
    hotelId: 'b4',
    name: 'Metro Suites',
    price: 4800,
    city: 'delhi',
    commissionPct: 9,
  },
  {
    hotelId: 'b5',
    name: 'Only B Stay',
    price: 2950,
    city: 'delhi',
    commissionPct: 18,
  },
];
