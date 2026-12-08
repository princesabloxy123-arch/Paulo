import {
  AccountType,
  AdminStatusResponse,
  ContractRecord,
  ContractStatus,
  InquiryStatus,
  ProjectCategory,
  ProjectItem,
  ProjectStage,
  RegistrationRecord,
} from '../types/sega';

async function requestJson<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const contentType = res.headers.get('content-type') || '';
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (res.status === 404 && !contentType.includes('application/json')) {
      throw new Error(
        'Servidor da API não encontrado (404). Recarregue a página de desenvolvimento ou republique o aplicativo se estiver usando o link compartilhado.'
      );
    }
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Falha na solicitação (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchServerProjects(): Promise<ProjectItem[]> {
  const data = await requestJson<{ projects: ProjectItem[] }>('/api/projects');
  return Array.isArray(data.projects) ? data.projects : [];
}

export async function submitPublicRegistration(payload: {
  fullName: string;
  email: string;
  phone: string;
  documentNumber: string;
  accountType: AccountType;
  city: string;
  uf: string;
  categoryInterest: ProjectCategory;
  projectId?: string;
  companyName?: string;
  capitalRange?: string;
  projectGoal: string;
}): Promise<{
  id: string;
  fullName: string;
  accountType: AccountType;
  categoryInterest: ProjectCategory;
  city: string;
  uf: string;
  status: InquiryStatus;
  createdAt: string;
}> {
  const data = await requestJson<{
    registration: {
      id: string;
      fullName: string;
      accountType: AccountType;
      categoryInterest: ProjectCategory;
      city: string;
      uf: string;
      status: InquiryStatus;
      createdAt: string;
    };
  }>('/api/registrations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.registration;
}

export async function submitContractToDesk(
  payload: {
    projectId: string;
    projectTitle: string;
    category: ProjectCategory;
    clientUid?: string;
    clientName: string;
    clientDocument: string;
    clientPhone?: string;
    clientEmail?: string;
    totalValue: number;
    paymentTerms: string;
    executionDays: number;
    status?: ContractStatus;
    clauseIds: string[];
    customClausesText: string;
  },
  adminToken?: string | null
): Promise<ContractRecord> {
  const data = await requestJson<{ contract: ContractRecord }>('/api/contracts', {
    method: 'POST',
    headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    body: JSON.stringify(payload),
  });
  return data.contract;
}

export async function fetchAdminStatus(
  adminToken?: string | null
): Promise<AdminStatusResponse> {
  return requestJson<AdminStatusResponse>('/api/admin/status', {
    headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
  });
}

export async function setupAdminPasscode(
  passcode: string
): Promise<{ token: string; mode: 'claimed' }> {
  return requestJson<{ token: string; mode: 'claimed' }>('/api/admin/setup', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
}

export async function loginAdminPasscode(
  passcode: string
): Promise<{ token: string; mode: 'env' | 'claimed' }> {
  return requestJson<{ token: string; mode: 'env' | 'claimed' }>(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }
  );
}

export async function fetchAdminOverview(adminToken: string): Promise<{
  registrations: RegistrationRecord[];
  contracts: ContractRecord[];
  projects: ProjectItem[];
}> {
  return requestJson('/api/admin/overview', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
}

export async function createOrSaveAdminProject(
  adminToken: string,
  project: Partial<ProjectItem>
): Promise<ProjectItem> {
  const data = await requestJson<{ project: ProjectItem }>(
    '/api/admin/projects',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(project),
    }
  );
  return data.project;
}

export async function updateAdminProjectProgress(
  adminToken: string,
  project: ProjectItem,
  status: ProjectStage,
  progressPercent: number
): Promise<void> {
  await requestJson(`/api/admin/projects/${encodeURIComponent(project.id)}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      status,
      progressPercent,
      title: project.title,
      category: project.category,
      location: project.location,
      areaM2: project.areaM2,
      estimatedValue: project.estimatedValue,
      expectedRoiPercent: project.expectedRoiPercent,
      durationDays: project.durationDays,
      summary: project.summary,
      specs: project.specs,
    }),
  });
}

export async function updateAdminRegistrationStatus(
  adminToken: string,
  registrationId: string,
  status: InquiryStatus
): Promise<RegistrationRecord> {
  const data = await requestJson<{ registration: RegistrationRecord }>(
    `/api/admin/registrations/${encodeURIComponent(registrationId)}`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status }),
    }
  );
  return data.registration;
}

export async function updateAdminContractStatus(
  adminToken: string,
  contractId: string,
  status: ContractStatus
): Promise<ContractRecord> {
  const data = await requestJson<{ contract: ContractRecord }>(
    `/api/admin/contracts/${encodeURIComponent(contractId)}`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status }),
    }
  );
  return data.contract;
}

export function truncateText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}
