import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

type ProjectCategory = 'casa' | 'predio' | 'galpao' | 'obra';
type ProjectStage =
  | 'planejamento'
  | 'fundacao'
  | 'montagem'
  | 'acabamento'
  | 'entregue';
type AccountType = 'client' | 'investor';
type ContractStatus =
  | 'rascunho'
  | 'aguardando_cliente'
  | 'assinado_cliente'
  | 'obra_fechada'
  | 'encerrado';
type InquiryStatus = 'novo' | 'em_analise' | 'contatado' | 'contratado';

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoredRegistration {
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

interface StoredContract {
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
  createdAt: string;
  updatedAt: string;
}

interface StoredProject {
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
  createdAt: string;
  updatedAt: string;
}

interface SegaStore {
  adminCredential: AdminCredential | null;
  registrations: StoredRegistration[];
  contracts: StoredContract[];
  projects: StoredProject[];
}

function resolveServerPort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    const cliPort = Number(process.argv[portArgIdx + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  if (process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT) {
    return Number(process.env.DEFAULT_APP_PORT || 3000);
  }
  return Number(process.env.PORT || process.env.DEFAULT_APP_PORT || 3000);
}

const PORT = resolveServerPort();
const DATA_DIR = path.resolve(process.cwd(), '.sega-data');
const STORE_PATH = path.resolve(DATA_DIR, 'sega-store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() ||
  crypto.randomBytes(32).toString('hex');

const VALID_CATEGORIES = new Set<ProjectCategory>([
  'casa',
  'predio',
  'galpao',
  'obra',
]);
const VALID_STAGES = new Set<ProjectStage>([
  'planejamento',
  'fundacao',
  'montagem',
  'acabamento',
  'entregue',
]);
const VALID_LEAD_STATUSES = new Set<InquiryStatus>([
  'novo',
  'em_analise',
  'contatado',
  'contratado',
]);
const VALID_CONTRACT_STATUSES = new Set<ContractStatus>([
  'rascunho',
  'aguardando_cliente',
  'assinado_cliente',
  'obra_fechada',
  'encerrado',
]);

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureStoreLoaded(): SegaStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const empty: SegaStore = {
      adminCredential: null,
      registrations: [],
      contracts: [],
      projects: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SegaStore>;
    return {
      adminCredential: parsed.adminCredential ?? null,
      registrations: Array.isArray(parsed.registrations)
        ? parsed.registrations
        : [],
      contracts: Array.isArray(parsed.contracts) ? parsed.contracts : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    };
  } catch {
    return {
      adminCredential: null,
      registrations: [],
      contracts: [],
      projects: [],
    };
  }
}

function saveStore(store: SegaStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanId(val: unknown, prefix: string): string {
  if (typeof val !== 'string') return `${prefix}-${Date.now()}`;
  const safe = val.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return safe || `${prefix}-${Date.now()}`;
}

function isEmail(val: string): boolean {
  return val.length >= 5 && val.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function hashPasscodeScrypt(passcode: string, salt: string): Buffer {
  return crypto.scryptSync(passcode, salt, 64);
}

function constantTimeMatchText(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function getAuthMode(store: SegaStore): 'env' | 'claimed' | 'unclaimed' {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) return 'env';
  if (store.adminCredential) return 'claimed';
  return 'unclaimed';
}

function signAdminToken(): string {
  const payload = {
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const payloadB64 = parts[0];
  const sigB64 = parts[1];
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      parsed.role === 'admin' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!verifyAdminToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Acesso administrativo não autorizado.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Health / Projects Public API
  app.get('/api/projects', (_req, res) => {
    const store = ensureStoreLoaded();
    res.json({ projects: store.projects });
  });

  // Public Client / Investor Registration (no email/Google login required)
  app.post('/api/registrations', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = cleanStr(body.fullName, 140);
    const email = cleanStr(body.email, 160).toLowerCase();
    const phone = cleanStr(body.phone, 30);
    const documentNumber = cleanStr(body.documentNumber, 24);
    const accountType: AccountType =
      body.accountType === 'investor' ? 'investor' : 'client';
    const city = cleanStr(body.city, 80);
    const uf = cleanStr(body.uf, 2).toUpperCase();
    const rawCat = cleanStr(body.categoryInterest, 20) as ProjectCategory;
    const categoryInterest: ProjectCategory = VALID_CATEGORIES.has(rawCat)
      ? rawCat
      : 'casa';
    const projectId = cleanStr(body.projectId, 128);
    const companyName = cleanStr(body.companyName, 120);
    const capitalRange = cleanStr(body.capitalRange, 80);
    const projectGoal = cleanStr(body.projectGoal, 800);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Informe seu nome completo ou razão social.' });
      return;
    }
    if (!isEmail(email)) {
      res.status(400).json({ error: 'Informe um endereço de e-mail válido para contato.' });
      return;
    }
    if (phone.length < 8) {
      res.status(400).json({ error: 'Informe um telefone ou WhatsApp válido.' });
      return;
    }
    if (documentNumber.length < 11) {
      res.status(400).json({ error: 'Informe um CPF ou CNPJ válido (mínimo 11 caracteres).' });
      return;
    }
    if (city.length < 2 || uf.length !== 2) {
      res.status(400).json({ error: 'Informe cidade e UF válidas (ex: Balneário Camboriú / SC).' });
      return;
    }

    const store = ensureStoreLoaded();
    const nowIso = new Date().toISOString();
    const record: StoredRegistration = {
      id: cleanId(`SEGA-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`, 'SEGA'),
      fullName,
      email,
      phone,
      documentNumber,
      accountType,
      city,
      uf,
      categoryInterest,
      projectId: projectId || undefined,
      companyName: companyName || undefined,
      capitalRange: accountType === 'investor' ? capitalRange || undefined : undefined,
      projectGoal:
        projectGoal ||
        `Interesse em ${categoryInterest} na região de ${city}/${uf}.`,
      status: 'novo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.registrations.unshift(record);
    if (store.registrations.length > 1000) {
      store.registrations = store.registrations.slice(0, 1000);
    }
    saveStore(store);

    res.status(201).json({
      registration: {
        id: record.id,
        fullName: record.fullName,
        accountType: record.accountType,
        categoryInterest: record.categoryInterest,
        city: record.city,
        uf: record.uf,
        status: record.status,
        createdAt: record.createdAt,
      },
    });
  });

  // Public or Admin Contract Submission from Mesa Contratante
  app.post('/api/contracts', (req, res) => {
    const isAdminCaller = verifyAdminToken(req.headers.authorization);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const projectId = cleanId(body.projectId, 'proj');
    const projectTitle = cleanStr(body.projectTitle, 140);
    const rawCat = cleanStr(body.category, 20) as ProjectCategory;
    const category: ProjectCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'casa';
    const clientName = cleanStr(body.clientName, 140);
    const clientDocument = cleanStr(body.clientDocument, 24);
    const clientPhone = cleanStr(body.clientPhone, 30);
    const clientEmail = cleanStr(body.clientEmail, 160).toLowerCase();
    const paymentTerms = cleanStr(body.paymentTerms, 400);
    const customClausesText = cleanStr(body.customClausesText, 6000);
    const totalValue = Number(body.totalValue);
    const executionDays = Number(body.executionDays);

    if (projectTitle.length < 3 || clientName.length < 2 || clientDocument.length < 11) {
      res.status(400).json({
        error: 'Preencha obra, nome completo e CPF/CNPJ válido (mín. 11 caracteres).',
      });
      return;
    }
    if (!Number.isFinite(totalValue) || totalValue <= 0) {
      res.status(400).json({ error: 'Valor global da obra deve ser maior que zero.' });
      return;
    }
    if (!Number.isFinite(executionDays) || executionDays < 1 || executionDays > 3650) {
      res.status(400).json({ error: 'Prazo de execução inválido.' });
      return;
    }

    const rawClauses = Array.isArray(body.clauseIds) ? body.clauseIds : [];
    const clauseIds = rawClauses
      .map((c) => cleanStr(c, 80))
      .filter((c) => c.length >= 2)
      .slice(0, 15);
    if (clauseIds.length === 0) {
      res.status(400).json({ error: 'Selecione ao menos uma cláusula legal.' });
      return;
    }

    const requestedStatus = cleanStr(body.status, 30) as ContractStatus;
    const status: ContractStatus =
      isAdminCaller && VALID_CONTRACT_STATUSES.has(requestedStatus)
        ? requestedStatus
        : 'aguardando_cliente';

    const store = ensureStoreLoaded();
    const nowIso = new Date().toISOString();
    const contract: StoredContract = {
      id: cleanId(`CTR-${Date.now()}`, 'CTR'),
      projectId,
      projectTitle,
      category,
      clientUid: cleanStr(body.clientUid, 120) || 'direto',
      clientName,
      clientDocument,
      clientPhone: clientPhone || undefined,
      clientEmail: clientEmail && isEmail(clientEmail) ? clientEmail : undefined,
      totalValue,
      paymentTerms:
        paymentTerms || 'Conforme medição físico-financeira acordada entre as partes.',
      executionDays,
      status,
      clauseIds,
      customClausesText,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.contracts.unshift(contract);
    if (store.contracts.length > 1000) {
      store.contracts = store.contracts.slice(0, 1000);
    }
    saveStore(store);

    res.status(201).json({ contract });
  });

  // Admin Auth Status
  app.get('/api/admin/status', (req, res) => {
    const store = ensureStoreLoaded();
    res.json({
      mode: getAuthMode(store),
      authenticated: verifyAdminToken(req.headers.authorization),
    });
  });

  // First-Run Atomic Admin Passcode Setup (locks once claimed or if ADMIN_PASSCODE env var is set)
  app.post('/api/admin/setup', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
      return;
    }

    const store = ensureStoreLoaded();
    const mode = getAuthMode(store);
    if (mode !== 'unclaimed') {
      res.status(409).json({
        error: 'A senha administrativa já está configurada. Utilize o login por senha.',
      });
      return;
    }

    const passcode = cleanStr((req.body as Record<string, unknown>)?.passcode, 128);
    if (passcode.length < 6) {
      res.status(400).json({
        error: 'A senha administrativa deve conter pelo menos 6 caracteres.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscodeScrypt(passcode, salt).toString('hex');
    store.adminCredential = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);

    const token = signAdminToken();
    res.status(201).json({ token, mode: 'claimed' });
  });

  // Admin Login with Passcode Only
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
      return;
    }

    const passcode = cleanStr((req.body as Record<string, unknown>)?.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Digite a senha do administrador.' });
      return;
    }

    const store = ensureStoreLoaded();
    const mode = getAuthMode(store);

    if (mode === 'unclaimed') {
      res.status(409).json({
        error: 'Nenhuma senha foi ativada ainda. Defina a senha inicial do administrador.',
      });
      return;
    }

    let valid = false;
    if (mode === 'env') {
      const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
      valid = envPass.length > 0 && constantTimeMatchText(passcode, envPass);
    } else if (store.adminCredential) {
      const derived = hashPasscodeScrypt(passcode, store.adminCredential.salt);
      const storedBuf = Buffer.from(store.adminCredential.hash, 'hex');
      valid =
        derived.length === storedBuf.length &&
        crypto.timingSafeEqual(derived, storedBuf);
    }

    if (!valid) {
      res.status(401).json({ error: 'Senha administrativa incorreta.' });
      return;
    }

    const token = signAdminToken();
    res.json({ token, mode });
  });

  // Admin Protected Overview (all client/investor contacts, contracts, projects)
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = ensureStoreLoaded();
    res.json({
      registrations: store.registrations,
      contracts: store.contracts,
      projects: store.projects,
    });
  });

  // Admin Protected: Create / Upsert Project
  app.post('/api/admin/projects', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = cleanStr(body.title, 140);
    const rawCat = cleanStr(body.category, 20) as ProjectCategory;
    const category: ProjectCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'casa';
    const location = cleanStr(body.location, 120);
    const rawStage = cleanStr(body.status, 30) as ProjectStage;
    const status: ProjectStage = VALID_STAGES.has(rawStage)
      ? rawStage
      : 'planejamento';
    const progressPercent = Math.max(
      0,
      Math.min(100, Number(body.progressPercent ?? 10))
    );
    const areaM2 = Number(body.areaM2);
    const estimatedValue = Number(body.estimatedValue);
    const expectedRoiPercent = Number(body.expectedRoiPercent ?? 25);
    const durationDays = Number(body.durationDays);
    const summary = cleanStr(body.summary, 1200);
    const specs = cleanStr(body.specs, 600);

    if (title.length < 3 || summary.length < 10) {
      res.status(400).json({ error: 'Informe título e resumo executivo da obra.' });
      return;
    }
    if (!Number.isFinite(areaM2) || areaM2 <= 0 || !Number.isFinite(estimatedValue) || estimatedValue < 0) {
      res.status(400).json({ error: 'Área ou valor inválido.' });
      return;
    }

    const store = ensureStoreLoaded();
    const nowIso = new Date().toISOString();
    const projectId = cleanId(body.id || `sega-${category}-${Date.now()}`, 'sega');

    const project: StoredProject = {
      id: projectId,
      title,
      category,
      location: location || 'Balneário Camboriú, SC',
      status,
      progressPercent,
      areaM2,
      estimatedValue,
      expectedRoiPercent: Number.isFinite(expectedRoiPercent)
        ? expectedRoiPercent
        : 25,
      durationDays:
        Number.isFinite(durationDays) && durationDays >= 1 ? durationDays : 45,
      summary,
      specs: specs || 'Estrutura pré-moldada SEGA · Garantia 5 anos',
      imageUrl: cleanStr(body.imageUrl, 400) || undefined,
      videoUrl: cleanStr(body.videoUrl, 400) || undefined,
      featured: Boolean(body.featured ?? true),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const existingIdx = store.projects.findIndex((p) => p.id === project.id);
    if (existingIdx >= 0) {
      store.projects[existingIdx] = {
        ...store.projects[existingIdx],
        ...project,
        createdAt: store.projects[existingIdx].createdAt,
      };
    } else {
      store.projects.unshift(project);
    }
    saveStore(store);

    res.status(201).json({ project });
  });

  // Admin Protected: Update Project Stage & Progress
  app.patch('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const projectId = cleanId(req.params.id, 'proj');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawStage = cleanStr(body.status, 30) as ProjectStage;
    const progressPercent = Math.max(
      0,
      Math.min(100, Number(body.progressPercent ?? 0))
    );

    if (!VALID_STAGES.has(rawStage)) {
      res.status(400).json({ error: 'Etapa de obra inválida.' });
      return;
    }

    const store = ensureStoreLoaded();
    const nowIso = new Date().toISOString();
    const idx = store.projects.findIndex((p) => p.id === projectId);
    if (idx >= 0) {
      store.projects[idx] = {
        ...store.projects[idx],
        status: rawStage,
        progressPercent,
        updatedAt: nowIso,
      };
    } else {
      const title = cleanStr(body.title, 140);
      const rawCat = cleanStr(body.category, 20) as ProjectCategory;
      const category: ProjectCategory = VALID_CATEGORIES.has(rawCat)
        ? rawCat
        : 'casa';
      if (title.length < 3) {
        res.status(404).json({ error: 'Obra não encontrada.' });
        return;
      }
      store.projects.unshift({
        id: projectId,
        title,
        category,
        location: cleanStr(body.location, 120) || 'Balneário Camboriú, SC',
        status: rawStage,
        progressPercent,
        areaM2: Number(body.areaM2) || 150,
        estimatedValue: Number(body.estimatedValue) || 500000,
        expectedRoiPercent: Number(body.expectedRoiPercent) || 25,
        durationDays: Number(body.durationDays) || 45,
        summary: cleanStr(body.summary, 1200) || title,
        specs: cleanStr(body.specs, 600) || 'Padrão Executivo SEGA',
        imageUrl: cleanStr(body.imageUrl, 400) || undefined,
        videoUrl: cleanStr(body.videoUrl, 400) || undefined,
        featured: Boolean(body.featured ?? true),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    saveStore(store);

    res.json({ ok: true });
  });

  // Admin Protected: Update Lead / Registration Status
  app.patch('/api/admin/registrations/:id', requireAdmin, (req, res) => {
    const regId = cleanId(req.params.id, 'SEGA');
    const nextStatus = cleanStr(
      (req.body as Record<string, unknown>)?.status,
      30
    ) as InquiryStatus;

    if (!VALID_LEAD_STATUSES.has(nextStatus)) {
      res.status(400).json({ error: 'Status de atendimento inválido.' });
      return;
    }

    const store = ensureStoreLoaded();
    const target = store.registrations.find((r) => r.id === regId);
    if (!target) {
      res.status(404).json({ error: 'Cadastro não encontrado.' });
      return;
    }

    target.status = nextStatus;
    target.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ registration: target });
  });

  // Admin Protected: Update Contract Status
  app.patch('/api/admin/contracts/:id', requireAdmin, (req, res) => {
    const ctrId = cleanId(req.params.id, 'CTR');
    const nextStatus = cleanStr(
      (req.body as Record<string, unknown>)?.status,
      30
    ) as ContractStatus;

    if (!VALID_CONTRACT_STATUSES.has(nextStatus)) {
      res.status(400).json({ error: 'Status de contrato inválido.' });
      return;
    }

    const store = ensureStoreLoaded();
    const target = store.contracts.find((c) => c.id === ctrId);
    if (!target) {
      res.status(404).json({ error: 'Contrato não encontrado.' });
      return;
    }

    target.status = nextStatus;
    target.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ contract: target });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota da API não encontrada.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SEGA Empreendimentos server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
