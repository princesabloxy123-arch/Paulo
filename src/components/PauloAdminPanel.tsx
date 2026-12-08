import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONTRACT_STATUS_LABELS,
  STAGE_LABELS,
} from '../data/segaCatalog';
import {
  createOrSaveAdminProject,
  fetchAdminOverview,
  fetchAdminStatus,
  formatBRL,
  loginAdminPasscode,
  setupAdminPasscode,
  updateAdminContractStatus,
  updateAdminProjectProgress,
  updateAdminRegistrationStatus,
} from '../lib/adminApi';
import {
  AdminStatusResponse,
  ContractRecord,
  ContractStatus,
  InquiryStatus,
  ProjectCategory,
  ProjectItem,
  ProjectStage,
  RegistrationRecord,
} from '../types/sega';

interface PauloAdminPanelProps {
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  projects: ProjectItem[];
  onRefreshProjects: () => Promise<void>;
  onOpenContractDesk: (project?: ProjectItem, lead?: RegistrationRecord) => void;
  onDirectoryLoaded: (rows: RegistrationRecord[]) => void;
}

const LEAD_STATUS_LABELS: Record<InquiryStatus, string> = {
  novo: 'Novo',
  em_analise: 'Em Análise',
  contatado: 'Contatado',
  contratado: 'Contratado',
};

function buildWhatsAppHref(phone: string, fullName: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '#';
  const normalized = digits.startsWith('55') ? digits : `55${digits}`;
  const msg = encodeURIComponent(
    `Olá ${fullName}, aqui é Paulo Sega da SEGA Empreendimentos Imobiliários. Recebemos seu cadastro na plataforma e gostaria de conversar sobre seu projeto.`
  );
  return `https://wa.me/${normalized}?text=${msg}`;
}

export const PauloAdminPanel: React.FC<PauloAdminPanelProps> = ({
  adminToken,
  onAdminTokenChange,
  projects,
  onRefreshProjects,
  onOpenContractDesk,
  onDirectoryLoaded,
}) => {
  const [adminTab, setAdminTab] = useState<'clientes' | 'obras' | 'contratos'>(
    'clientes'
  );
  const [authStatus, setAuthStatus] = useState<AdminStatusResponse | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [leadFilter, setLeadFilter] = useState<'all' | 'client' | 'investor'>(
    'all'
  );

  // Create new project form state
  const [showNewProject, setShowNewProject] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProjectCategory>('casa');
  const [newLocation, setNewLocation] = useState('Balneário Camboriú, SC');
  const [newAreaM2, setNewAreaM2] = useState(180);
  const [newValue, setNewValue] = useState(720000);
  const [newDays, setNewDays] = useState(60);
  const [newRoi, setNewRoi] = useState(26);
  const [newSummary, setNewSummary] = useState('');
  const [newSpecs, setNewSpecs] = useState(
    'Estrutura pré-moldada SEGA · Garantia 5 anos · ART CREA-SC'
  );

  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminStatus(adminToken)
      .then((res) => {
        if (!active) return;
        setAuthStatus(res);
        if (adminToken && !res.authenticated) {
          onAdminTokenChange(null);
        }
      })
      .catch((error) => {
        if (!active) return;
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Não foi possível conectar ao servidor administrativo.'
        );
      });
    return () => {
      active = false;
    };
  }, [adminToken, onAdminTokenChange]);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const overview = await fetchAdminOverview(adminToken);
      setRegistrations(overview.registrations);
      setContracts(overview.contracts);
      onDirectoryLoaded(overview.registrations);
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : 'Erro ao carregar dados administrativos.'
      );
    } finally {
      setLoading(false);
    }
  }, [adminToken, onDirectoryLoaded]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  async function handlePasscodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const cleaned = passcodeInput.trim();
    if (!cleaned) {
      setAuthError('Digite a senha administrativa.');
      return;
    }

    setAuthBusy(true);
    try {
      const currentStatus = authStatus ?? (await fetchAdminStatus(adminToken));
      setAuthStatus(currentStatus);

      if (currentStatus.mode === 'unclaimed') {
        const res = await setupAdminPasscode(cleaned);
        onAdminTokenChange(res.token);
      } else {
        const res = await loginAdminPasscode(cleaned);
        onAdminTokenChange(res.token);
      }
      setPasscodeInput('');
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Senha incorreta.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    if (newTitle.trim().length < 3 || newSummary.trim().length < 10) {
      setFeedback('Informe título e descrição detalhada da obra.');
      return;
    }

    setActionBusy(true);
    setFeedback(null);
    try {
      await createOrSaveAdminProject(adminToken, {
        title: newTitle,
        category: newCategory,
        location: newLocation,
        areaM2: Number(newAreaM2),
        estimatedValue: Number(newValue),
        expectedRoiPercent: Number(newRoi),
        durationDays: Number(newDays),
        summary: newSummary,
        specs: newSpecs,
        status: 'planejamento',
        progressPercent: 10,
        featured: true,
      });

      setNewTitle('');
      setNewSummary('');
      setShowNewProject(false);
      await onRefreshProjects();
      setFeedback('Novo empreendimento cadastrado no portfólio SEGA.');
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Erro ao salvar empreendimento.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleUpdateProjectProgress(
    project: ProjectItem,
    nextStage: ProjectStage,
    nextProgress: number
  ) {
    if (!adminToken) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      await updateAdminProjectProgress(
        adminToken,
        project,
        nextStage,
        nextProgress
      );
      await onRefreshProjects();
      setFeedback(
        `Andamento da obra "${project.title}" atualizado para ${nextProgress}%.`
      );
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Erro ao atualizar obra.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleUpdateRegistrationStatus(
    reg: RegistrationRecord,
    nextStatus: InquiryStatus
  ) {
    if (!adminToken) return;
    setActionBusy(true);
    try {
      const updated = await updateAdminRegistrationStatus(
        adminToken,
        reg.id,
        nextStatus
      );
      setRegistrations((prev) =>
        prev.map((item) => (item.id === reg.id ? updated : item))
      );
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Erro ao atualizar status.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleUpdateContractStatus(
    contract: ContractRecord,
    nextStatus: ContractStatus
  ) {
    if (!adminToken) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      const updated = await updateAdminContractStatus(
        adminToken,
        contract.id,
        nextStatus
      );
      setContracts((prev) =>
        prev.map((c) => (c.id === contract.id ? updated : c))
      );
      setFeedback(
        `Status do contrato "${contract.projectTitle}" atualizado para ${CONTRACT_STATUS_LABELS[nextStatus]}.`
      );
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Erro ao atualizar contrato.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  if (!adminToken) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border-[3px] border-[#6E7573] rounded-xl p-8 space-y-5 shadow-sm">
          <p className="text-xs font-medium text-[#8C6D46]">
            Área Restrita da Diretoria · Sem Login por E-mail
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#181E1C]">
            Painel Administrativo — Paulo Sega
          </h1>
          <p className="text-sm text-[#4A5350] leading-relaxed">
            {authStatus?.mode === 'unclaimed'
              ? 'Primeiro acesso detectado: defina abaixo a senha do administrador (mínimo 6 caracteres) para ativar o painel com armazenamento criptografado no servidor.'
              : 'Digite apenas a senha do administrador para visualizar todos os clientes e investidores cadastrados, seus telefones e e-mails, e gerenciar obras e contratos.'}
          </p>

          {authError && (
            <div className="p-3 bg-[#FDF2F2] border border-[#E8C5C5] text-[#7D2424] text-xs rounded-md">
              {authError}
            </div>
          )}

          <form onSubmit={handlePasscodeSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-passcode-input"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                {authStatus?.mode === 'unclaimed'
                  ? 'Definir Senha Inicial do Administrador'
                  : 'Senha do Administrador'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6B7571] absolute left-3.5 top-3" />
                <input
                  id="admin-passcode-input"
                  type="password"
                  required
                  minLength={6}
                  maxLength={128}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Digite a senha do administrador"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              {authBusy
                ? 'Validando...'
                : authStatus?.mode === 'unclaimed'
                  ? 'Ativar Senha e Abrir Painel'
                  : 'Entrar no Painel Paulo'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const totalVGV = projects.reduce((sum, p) => sum + p.estimatedValue, 0);
  const closedContractsCount = contracts.filter(
    (c) => c.status === 'obra_fechada' || c.status === 'encerrado'
  ).length;

  const filteredRegistrations =
    leadFilter === 'all'
      ? registrations
      : registrations.filter((reg) => reg.accountType === leadFilter);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5A6662] mb-2">
            Gestão Executiva SEGA · Acesso Direto da Diretoria
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181E1C]">
            Painel Administrativo Paulo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAdminData()}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#D4CFC4] bg-white text-xs font-medium text-[#181E1C] rounded-md hover:bg-[#EFECE6] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar Cadastros
          </button>
          <button
            type="button"
            onClick={() => onOpenContractDesk()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Abrir Mesa Contratante
          </button>
          <button
            type="button"
            onClick={() => onAdminTokenChange(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D4CFC4] bg-white text-xs font-medium text-[#4A5350] rounded-md hover:text-[#181E1C] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-5">
          <p className="text-xs text-[#5A6662] mb-1">Cadastros Recebidos</p>
          <p className="font-mono text-2xl font-semibold text-[#181E1C] tabular-nums">
            {registrations.length} pessoas
          </p>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-5">
          <p className="text-xs text-[#5A6662] mb-1">VGV Sob Gestão</p>
          <p className="font-mono text-2xl font-semibold text-[#181E1C] tabular-nums">
            {formatBRL(totalVGV)}
          </p>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-5">
          <p className="text-xs text-[#5A6662] mb-1">Obras no Portfólio</p>
          <p className="font-mono text-2xl font-semibold text-[#181E1C] tabular-nums">
            {projects.length}
          </p>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-5">
          <p className="text-xs text-[#5A6662] mb-1">Contratos / Fechados</p>
          <p className="font-mono text-2xl font-semibold text-[#3E4D48] tabular-nums">
            {contracts.length} / {closedContractsCount}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-4 bg-[#EEF3F0] border border-[#B8CCC1] text-[#1D352B] text-sm rounded-lg">
          {feedback}
        </div>
      )}

      {/* Admin Sub-tabs */}
      <div
        role="tablist"
        className="flex flex-wrap items-center gap-2 p-2 bg-[#EFECE6] rounded-lg border-[3px] border-[#6E7573] w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'clientes'}
          onClick={() => setAdminTab('clientes')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border-[3px] transition-colors cursor-pointer ${
            adminTab === 'clientes'
              ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
              : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
          }`}
        >
          <span>Clientes &amp; Investidores ({registrations.length})</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'obras'}
          onClick={() => setAdminTab('obras')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border-[3px] transition-colors cursor-pointer ${
            adminTab === 'obras'
              ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
              : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
          }`}
        >
          <span>Obras &amp; Andamento</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'contratos'}
          onClick={() => setAdminTab('contratos')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border-[3px] transition-colors cursor-pointer ${
            adminTab === 'contratos'
              ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
              : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
          }`}
        >
          <span>Contratos &amp; Fechamento ({contracts.length})</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* TAB 1: CLIENTES & INVESTIDORES CAPTADOS (WITH CONTACTS & EMAIL + DIRECT CONTACT ACTIONS) */}
      {adminTab === 'clientes' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#181E1C] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#3E4D48]" />
              Cadastros Recebidos para Contato ({filteredRegistrations.length})
            </h2>
            <div className="flex items-center gap-1.5 p-1.5 bg-[#EFECE6] rounded-md border-[3px] border-[#6E7573] text-xs">
              {(['all', 'client', 'investor'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLeadFilter(f)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded border-[3px] cursor-pointer ${
                    leadFilter === f
                      ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
                      : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573]'
                  }`}
                >
                  <span>
                    {f === 'all'
                      ? 'Todos'
                      : f === 'client'
                        ? 'Clientes'
                        : 'Investidores'}
                  </span>
                  <ChevronDown className="w-3 h-3 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="h-28 bg-[#EFECE6] rounded-lg animate-pulse" />
          ) : filteredRegistrations.length === 0 ? (
            <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 text-sm text-[#5A6662]">
              Nenhum cadastro recebido nesta categoria ainda. Toda pessoa que preencher o formulário de Cliente ou Investidor aparecerá aqui com telefone e e-mail para contato.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredRegistrations.map((reg) => {
                const selectedProj = projects.find((p) => p.id === reg.projectId);
                return (
                  <div
                    key={reg.id}
                    className="bg-white border-[2px] border-[#D4CFC4] rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#8C6D46] font-semibold uppercase tracking-wide">
                          {reg.accountType === 'investor'
                            ? 'Investidor'
                            : 'Cliente'}{' '}
                          · {CATEGORY_LABELS[reg.categoryInterest]}
                        </p>
                        <h3 className="text-lg font-semibold text-[#181E1C]">
                          {reg.fullName}
                        </h3>
                        <p className="text-xs text-[#6B7571]">
                          {reg.city} / {reg.uf} · CPF/CNPJ:{' '}
                          <span className="font-mono">{reg.documentNumber}</span>
                        </p>
                      </div>

                      <select
                        value={reg.status}
                        disabled={actionBusy}
                        onChange={(e) =>
                          void handleUpdateRegistrationStatus(
                            reg,
                            e.target.value as InquiryStatus
                          )
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-[#D4CFC4] rounded bg-[#FAF9F6]"
                      >
                        {Object.entries(LEAD_STATUS_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Prominent Contact Box */}
                    <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded-lg p-3.5 space-y-1.5 text-xs">
                      <p className="flex items-center gap-2 text-[#181E1C] font-mono font-semibold">
                        <Phone className="w-3.5 h-3.5 text-[#3E4D48] shrink-0" />
                        <span>{reg.phone}</span>
                      </p>
                      <p className="flex items-center gap-2 text-[#181E1C] break-all">
                        <Mail className="w-3.5 h-3.5 text-[#3E4D48] shrink-0" />
                        <span>{reg.email}</span>
                      </p>
                      {reg.companyName && (
                        <p className="text-[#4A5350]">
                          Empresa: <strong>{reg.companyName}</strong>
                        </p>
                      )}
                      {reg.capitalRange && (
                        <p className="text-[#3E4D48] font-medium">
                          Aporte Pretendido: {reg.capitalRange}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-[#4A5350] leading-relaxed">
                      {reg.projectGoal}
                    </p>

                    {/* Direct Contact & Contract Actions for Paulo */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2DFD7]">
                      <a
                        href={buildWhatsAppHref(reg.phone, reg.fullName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1F7A3E] text-white text-xs font-semibold rounded-md hover:bg-[#186030] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Chamar no WhatsApp
                      </a>
                      <a
                        href={`mailto:${encodeURIComponent(reg.email)}?subject=${encodeURIComponent(
                          'Atendimento SEGA Empreendimentos — Paulo Sega'
                        )}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D4CFC4] bg-white text-[#181E1C] text-xs font-medium rounded-md hover:bg-[#EFECE6] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Enviar E-mail
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenContractDesk(selectedProj, reg)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer ml-auto"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Gerar Contrato
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OBRAS */}
      {adminTab === 'obras' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#181E1C] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#3E4D48]" />
              Controle de Empreendimentos
            </h2>
            <button
              type="button"
              onClick={() => setShowNewProject((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {showNewProject ? 'Fechar Formulário' : 'Nova Obra / Projeto'}
            </button>
          </div>

          {showNewProject && (
            <form
              onSubmit={handleCreateProject}
              className="bg-white border border-[#E2DFD7] rounded-lg p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    Título do Empreendimento
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex: Residencial Nações BC"
                    className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    Categoria
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as ProjectCategory)
                    }
                    className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md"
                  >
                    <option value="casa">Casa</option>
                    <option value="predio">Prédio / Edifício</option>
                    <option value="galpao">Galpão Industrial</option>
                    <option value="obra">Obra de Construção</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    Localização
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    Área (m²)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={newAreaM2}
                    onChange={(e) => setNewAreaM2(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D4CFC4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    Valor Estimado (R$)
                  </label>
                  <input
                    type="number"
                    min={10000}
                    step={10000}
                    value={newValue}
                    onChange={(e) => setNewValue(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D4CFC4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    Prazo (Dias)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newDays}
                    onChange={(e) => setNewDays(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D4CFC4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5350] mb-1">
                    ROI Est. (% a.a.)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={newRoi}
                    onChange={(e) => setNewRoi(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D4CFC4] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A5350] mb-1">
                  Resumo Executivo da Obra
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={1200}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A5350] mb-1">
                  Especificações Técnicas
                </label>
                <input
                  type="text"
                  required
                  maxLength={600}
                  value={newSpecs}
                  onChange={(e) => setNewSpecs(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4CFC4] rounded-md"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="px-5 py-2.5 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer"
                >
                  Salvar Empreendimento
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E2DFD7] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-[#5A6662]">
                  <th className="py-3 px-4 font-semibold">Empreendimento</th>
                  <th className="py-3 px-4 font-semibold">Categoria</th>
                  <th className="py-3 px-4 font-semibold text-right">
                    Valor Est.
                  </th>
                  <th className="py-3 px-4 font-semibold">Etapa da Obra</th>
                  <th className="py-3 px-4 font-semibold text-right">
                    Avanço (%)
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7]">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#181E1C]">{p.title}</p>
                      <p className="text-[#6B7571]">{p.location}</p>
                    </td>
                    <td className="py-3 px-4 text-[#4A5350]">
                      {CATEGORY_LABELS[p.category]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#181E1C]">
                      {formatBRL(p.estimatedValue)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={p.status}
                        disabled={actionBusy}
                        onChange={(e) =>
                          void handleUpdateProjectProgress(
                            p,
                            e.target.value as ProjectStage,
                            p.progressPercent
                          )
                        }
                        className="px-2 py-1 border border-[#D4CFC4] rounded bg-white text-xs"
                      >
                        {Object.entries(STAGE_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        defaultValue={p.progressPercent}
                        onBlur={(e) => {
                          const val = Math.max(
                            0,
                            Math.min(100, Number(e.target.value))
                          );
                          if (val !== p.progressPercent) {
                            void handleUpdateProjectProgress(p, p.status, val);
                          }
                        }}
                        className="w-16 px-2 py-1 text-right font-mono tabular-nums border border-[#D4CFC4] rounded"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenContractDesk(p)}
                        className="text-[#3E4D48] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Fechar Contrato
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CONTRATOS */}
      {adminTab === 'contratos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#181E1C] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#3E4D48]" />
              Contratos &amp; Fechamento de Obra ({contracts.length})
            </h2>
            <button
              type="button"
              onClick={() => onOpenContractDesk()}
              className="px-4 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer"
            >
              Novo Contrato na Mesa
            </button>
          </div>

          {contracts.length === 0 ? (
            <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 text-sm text-[#5A6662]">
              Nenhum contrato registrado ainda. Utilize a Mesa Contratante para
              emitir e fechar contratos de obra.
            </div>
          ) : (
            <div className="bg-white border border-[#E2DFD7] rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-[#5A6662]">
                    <th className="py-3 px-4 font-semibold">Obra / Objeto</th>
                    <th className="py-3 px-4 font-semibold">Contratante</th>
                    <th className="py-3 px-4 font-semibold text-right">
                      Valor Global
                    </th>
                    <th className="py-3 px-4 font-semibold text-right">
                      Prazo
                    </th>
                    <th className="py-3 px-4 font-semibold">Cláusulas</th>
                    <th className="py-3 px-4 font-semibold">Status / Fechamento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DFD7]">
                  {contracts.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#181E1C]">
                          {c.projectTitle}
                        </p>
                        <p className="text-[#6B7571]">
                          {CATEGORY_LABELS[c.category]}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#181E1C]">
                          {c.clientName}
                        </p>
                        <p className="font-mono text-[#6B7571]">
                          {c.clientDocument}
                        </p>
                        {(c.clientPhone || c.clientEmail) && (
                          <p className="text-[11px] text-[#4A5350] mt-0.5">
                            {[c.clientPhone, c.clientEmail]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#181E1C]">
                        {formatBRL(c.totalValue)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {c.executionDays} d
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {c.clauseIds.length} na lei
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.status}
                          disabled={actionBusy}
                          onChange={(e) =>
                            void handleUpdateContractStatus(
                              c,
                              e.target.value as ContractStatus
                            )
                          }
                          className="px-2.5 py-1.5 border border-[#D4CFC4] rounded bg-white text-xs font-medium"
                        >
                          {Object.entries(CONTRACT_STATUS_LABELS).map(
                            ([val, label]) => (
                              <option key={val} value={val}>
                                {label}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
