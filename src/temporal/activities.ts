import axios, { AxiosError } from 'axios';
import { ApplicationFailure } from '@temporalio/activity';
import { config } from '../config';
import { createActivityLogger } from '../logger';
import type { SupplierHotel } from '../domain/types';

const log = createActivityLogger('supplier-fetch');

function supplierUrl(path: string, city: string): string {
  const base = config.APP_BASE_URL.replace(/\/$/, '');
  return `${base}${path}?city=${encodeURIComponent(city)}`;
}

async function fetchSupplier(
  label: 'A' | 'B',
  city: string,
): Promise<SupplierHotel[]> {
  const path = label === 'A' ? '/supplierA/hotels' : '/supplierB/hotels';
  const url = supplierUrl(path, city);
  log.info({ url, label }, 'Fetching supplier');

  try {
    const res = await axios.get<SupplierHotel[]>(url, {
      timeout: config.SUPPLIER_HTTP_TIMEOUT_MS,
      validateStatus: (s) => s >= 200 && s < 300,
    });
    log.debug({ label, count: res.data?.length ?? 0 }, 'Supplier response');
    return res.data;
  } catch (err) {
    const ax = err as AxiosError;
    log.error(
      {
        label,
        message: ax.message,
        code: ax.code,
        status: ax.response?.status,
      },
      'Supplier request failed',
    );
    throw ApplicationFailure.create({
      message: `Supplier ${label} unreachable: ${ax.message}`,
      cause: ax instanceof Error ? ax : undefined,
      nonRetryable: false,
    });
  }
}

export async function fetchSupplierA(city: string): Promise<SupplierHotel[]> {
  return fetchSupplier('A', city);
}

export async function fetchSupplierB(city: string): Promise<SupplierHotel[]> {
  return fetchSupplier('B', city);
}
