import type {
  AdminStatsDto,
  AdminUpdateReportInput,
  AdminUserDto,
  FloodReportDto,
  PaginatedReportsResponse,
  PublicFloodReportInput,
} from '@plov-chrok/shared';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      const payload = (await response.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(payload.message)) {
        message = payload.message[0] ?? message;
      } else if (typeof payload.message === 'string') {
        message = payload.message;
      }
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiRequestError(message, response.status);
  }

  return (await response.json()) as T;
}

export async function fetchProvinces(): Promise<string[]> {
  const data = await apiFetch<{ provinces: string[] }>(
    '/api/administrative-areas/provinces',
  );
  return data.provinces;
}

export async function fetchDistricts(province: string): Promise<string[]> {
  const params = new URLSearchParams({ province });
  const data = await apiFetch<{ districts: string[] }>(
    `/api/administrative-areas/districts?${params.toString()}`,
  );
  return data.districts;
}

export async function fetchCommunes(
  province: string,
  district: string,
): Promise<Array<{ id: string; commune: string }>> {
  const params = new URLSearchParams({ province, district });
  const data = await apiFetch<{ communes: Array<{ id: string; commune: string }> }>(
    `/api/administrative-areas/communes?${params.toString()}`,
  );
  return data.communes;
}

export async function submitPublicFloodReport(
  payload: PublicFloodReportInput,
): Promise<{
  id: string;
  submittedAt: string;
  verificationStatus: 'Pending';
}> {
  return apiFetch('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginAdmin(
  email: string,
  password: string,
): Promise<{ user: AdminUserDto }> {
  return apiFetch('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutAdmin(): Promise<{ ok: true }> {
  return apiFetch('/api/admin/auth/logout', { method: 'POST' });
}

export async function fetchCurrentAdmin(): Promise<{ user: AdminUserDto }> {
  return apiFetch('/api/admin/auth/me');
}

export interface AdminReportFilters {
  status?: string;
  province?: string;
  district?: string;
  areaFloodFrequency?: string;
  floodDepth?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export function buildAdminFilterQueryString(filters: AdminReportFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  });
  return params.toString();
}

export async function fetchAdminStats(): Promise<AdminStatsDto> {
  return apiFetch('/api/admin/reports/stats');
}

export async function fetchAdminReports(
  filters: AdminReportFilters,
): Promise<PaginatedReportsResponse> {
  const qs = buildAdminFilterQueryString(filters);
  return apiFetch(`/api/admin/reports${qs ? `?${qs}` : ''}`);
}

export async function fetchAdminMapReports(
  filters: AdminReportFilters,
): Promise<{ items: FloodReportDto[] }> {
  const qs = buildAdminFilterQueryString(filters);
  return apiFetch(`/api/admin/reports/map${qs ? `?${qs}` : ''}`);
}

export async function updateAdminReport(
  id: string,
  payload: AdminUpdateReportInput,
): Promise<FloodReportDto> {
  return apiFetch(`/api/admin/reports/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
