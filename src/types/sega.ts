export type ProjectCategory = 'casa' | 'predio' | 'galpao' | 'obra';

export type ProjectStage =
  | 'planejamento'
  | 'fundacao'
  | 'montagem'
  | 'acabamento'
  | 'entregue';

export type AccountType = 'client' | 'investor';

export type ContractStatus =
  | 'rascunho'
  | 'aguardando_cliente'
  | 'assinado_cliente'
  | 'obra_fechada'
  | 'encerrado';

export type InquiryStatus = 'novo' | 'em_analise' | 'contatado' | 'contratado';

export interface ProjectItem {
  id: string;
  title: string;
  category: ProjectCategory;
  location: string;
  status: ProjectStage;
  progressPercent: number;
  areaM2: number;
  estimatedValue: number;
  expectedRoiPercent?: number;
  durationDays: number;
  summary: string;
  specs: string;
  imageUrl?: string;
  videoUrl?: string;
  featured: boolean;
  isCatalogFallback?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  accountType: AccountType;
  city: string;
  uf: string;
  interestCategory: ProjectCategory;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone: string;
  documentNumber: string;
  companyName?: string;
  capitalRange?: string;
  projectGoal?: string;
  updatedAt?: unknown;
}

export interface LegalClause {
  id: string;
  numberLabel: string;
  title: string;
  legalBasis: string;
  applicableTo: ProjectCategory[];
  body: string;
}

export interface ContractRecord {
  id: string;
  projectId: string;
  projectTitle: string;
  category: ProjectCategory;
  clientUid: string;
  clientName: string;
  clientDocument: string;
  clientPhone?: string;
  clientEmail?: string;
  totalValue: number;
  paymentTerms: string;
  executionDays: number;
  status: ContractStatus;
  clauseIds: string[];
  customClausesText: string;
  clientAcceptedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquiryRecord {
  id: string;
  submittedByUid: string;
  fullName: string;
  email: string;
  phone: string;
  documentNumber: string;
  leadType: 'cliente' | 'investidor';
  categoryInterest: ProjectCategory;
  capitalTicket?: string;
  city: string;
  projectId?: string;
  message: string;
  status: InquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RegistrationRecord {
  id: string;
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
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ClientDirectoryRow {
  profile: UserProfile;
  privateInfo: UserPrivateInfo | null;
}

export interface AdminStatusResponse {
  mode: 'env' | 'claimed' | 'unclaimed';
  authenticated: boolean;
}
