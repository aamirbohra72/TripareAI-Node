import { proxyActivities } from '@temporalio/workflow';
import { mergeOffers } from '../../domain/mergeOffers';
import type { MergedHotelOffer, SupplierHotel } from '../../domain/types';

const { fetchSupplierA, fetchSupplierB } = proxyActivities<{
  fetchSupplierA(city: string): Promise<SupplierHotel[]>;
  fetchSupplierB(city: string): Promise<SupplierHotel[]>;
}>({
  startToCloseTimeout: '30s',
  retry: {
    initialInterval: '1s',
    maximumAttempts: 3,
    backoffCoefficient: 2,
  },
});

export async function hotelOffersWorkflow(
  city: string,
): Promise<MergedHotelOffer[]> {
  const [listA, listB] = await Promise.all([
    fetchSupplierA(city),
    fetchSupplierB(city),
  ]);
  return mergeOffers(listA, listB, city);
}
