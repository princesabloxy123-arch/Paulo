import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  FileText,
  KeyRound,
  Lock,
  Shield,
  TrendingUp,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  STAGE_LABELS,
} from '../data/segaCatalog';
import {
  fetchAdminStatus,
  formatBRL,
  loginAdminPasscode,
  setupAdminPasscode,
  submitPublicRegistration,
  truncateText,
} from '../lib/adminApi';
import {
  AccountType,
  AdminStatusResponse,
  InquiryStatus,
  ProjectCategory,
  ProjectItem,
} from '../types/sega';

interface PortalAuthAndIntakeProps {
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  initialTab?: 'client' | 'investor' | 'admin';
  preselectedProject?: ProjectItem | null;
  projects: ProjectItem[];
  onGoToAdmin: () => void;
  onOpenContractDesk: (project?: ProjectItem) => void;
}

const CAPITAL_TICKETS = [
  'R$ 250 mil – R$ 500 mil',
  'R$ 500 mil – R$ 1,5 milhão',
  'R$ 1,5 milhão – R$ 5 milhões',
  'Acima de R$ 5 milhões',
];

interface SessionReceipt {
  id: string;
  fullName: string;
  accountType: AccountType;
  categoryInterest: ProjectCategory;
  city: string;
  uf: string;
  status: InquiryStatus;
}

export const PortalAuthAndIntake: React.FC<PortalAuthAndIntakeProps> = ({
  adminToken,
  onAdminTokenChange,
  initialTab = 'client',
  preselectedProject,
  projects,
  onGoToAdmin,
  onOpenContractDesk,
}) => {
  const [portalTab, setPortalTab] = useState<'client' | 'investor' | 'admin'>(
    initialTab
  );

  // Direct Registration Form (no email/Google sign-in required)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Balneário Camboriú');
  const [uf, setUf] = useState('SC');
  const [categoryInterest, setCategoryInterest] = useState<ProjectCategory>(
    preselectedProject?.category ?? 'casa'
  );
  const [companyName, setCompanyName] = useState('');
  const [capitalRange, setCapitalRange] = useState(CAPITAL_TICKETS[1]);
  const [projectGoal, setProjectGoal] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(
    preselectedProject?.id ?? projects[0]?.id ?? ''
  );
  const [recentReceipts, setRecentReceipts] = useState<SessionReceipt[]>([]);

  // Admin Passcode Gate state
  const [adminStatus, setAdminStatus] = useState<AdminStatusResponse | null>(
    null
  );
  const [passcodeInput, setPasscodeInput] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  // Investor ROI Simulator state
  const [simAporte, setSimAporte] = useState(750000);
  const [simPrazoMeses, setSimPrazoMeses] = useState(18);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setPortalTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (preselectedProject) {
      setCategoryInterest(preselectedProject.category);
      setSelectedProjectId(preselectedProject.id);
    }
  }, [preselectedProject]);

  useEffect(() => {
    if (portalTab !== 'admin') return;
    let active = true;
    fetchAdminStatus(adminToken)
      .then((res) => {
        if (active) setAdminStatus(res);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: 'error',
          text:
            error instanceof Error
              ? error.message
              : 'Não foi possível conectar ao servidor administrativo.',
        });
      });
    return () => {
      active = false;
    };
  }, [portalTab, adminToken]);

  async function handleRegistrationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const cleanName = truncateText(fullName, 140);
    const cleanEmail = truncateText(email.trim().toLowerCase(), 160);
    const cleanDoc = truncateText(documentNumber, 24);
    const cleanPhone = truncateText(phone, 30);
    const cleanCity = truncateText(city, 80);
    const cleanUf = truncateText(uf.toUpperCase(), 2);

    if (cleanName.length < 2 || cleanDoc.length < 11 || cleanPhone.length < 8) {
      setFeedback({
        type: 'error',
        text: 'Preencha Nome completo, CPF/CNPJ válido (mín. 11 dígitos) e Telefone/WhatsApp.',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFeedback({
        type: 'error',
        text: 'Informe um endereço de e-mail válido para que nossa diretoria entre em contato.',
      });
      return;
    }

    if (cleanUf.length !== 2) {
      setFeedback({
        type: 'error',
        text: 'Informe a sigla UF com 2 letras (ex: SC).',
      });
      return;
    }

    const accountType: AccountType =
      portalTab === 'investor' ? 'investor' : 'client';
    const goalText = truncateText(
      projectGoal ||
        `Interesse em ${CATEGORY_LABELS[categoryInterest]} na região de ${cleanCity}/${cleanUf}.`,
      800
    );

    setSubmitting(true);
    try {
      const saved = await submitPublicRegistration({
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        documentNumber: cleanDoc,
        accountType,
        city: cleanCity,
        uf: cleanUf,
        categoryInterest,
        projectId: selectedProjectId || undefined,
        companyName: truncateText(companyName, 120) || undefined,
        capitalRange:
          accountType === 'investor' ? truncateText(capitalRange, 80) : undefined,
        projectGoal: goalText,
      });

      setRecentReceipts((prev) => [saved, ...prev]);
      setFullName('');
      setEmail('');
      setDocumentNumber('');
      setPhone('');
      setCompanyName('');
      setProjectGoal('');

      setFeedback({
        type: 'success',
        text:
          accountType === 'investor'
            ? `Cadastro de Investidor (${saved.id}) enviado com sucesso! Seus dados de contato e e-mail já estão no Painel do Administrador Paulo para retorno.`
            : `Cadastro de Cliente (${saved.id}) enviado com sucesso! Paulo recebeu seu telefone e e-mail no painel administrativo e entrará em contato.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Não foi possível concluir o cadastro agora.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminPasscodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!passcodeInput.trim()) {
      setFeedback({ type: 'error', text: 'Digite a senha do administrador.' });
      return;
    }

    setAdminBusy(true);
    try {
      const currentStatus = adminStatus ?? (await fetchAdminStatus(adminToken));
      setAdminStatus(currentStatus);

      if (currentStatus.mode === 'unclaimed') {
        const res = await setupAdminPasscode(passcodeInput.trim());
        onAdminTokenChange(res.token);
      } else {
        const res = await loginAdminPasscode(passcodeInput.trim());
        onAdminTokenChange(res.token);
      }
      setPasscodeInput('');
      onGoToAdmin();
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Senha administrativa incorreta.',
      });
    } finally {
      setAdminBusy(false);
    }
  }

  // ROI projection math for Balneário Camboriú SPE
  const annualRate = 0.28;
  const projectedGain = Math.round(
    simAporte * (annualRate * (simPrazoMeses / 12))
  );
  const projectedTotal = simAporte + projectedGain;

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header & Role Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5A6662] mb-2">
            Cadastro Direto · Captação Executiva sem Login por E-mail
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181E1C] text-balance">
            Portal de Clientes, Investidores e Diretoria
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Perfis de acesso"
          className="flex flex-wrap items-center gap-2 p-2 bg-[#EFECE6] rounded-lg border-[3px] border-[#6E7573]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={portalTab === 'client'}
            onClick={() => setPortalTab('client')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              portalTab === 'client'
                ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
                : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
            }`}
          >
            <span>Cadastro de Cliente</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portalTab === 'investor'}
            onClick={() => setPortalTab('investor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              portalTab === 'investor'
                ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
                : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
            }`}
          >
            <span>Cadastro de Investidor</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portalTab === 'admin'}
            onClick={() => setPortalTab('admin')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              portalTab === 'admin'
                ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
                : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
            }`}
          >
            <span>Painel Paulo (Senha)</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-lg border text-sm ${
            feedback.type === 'success'
              ? 'bg-[#EEF3F0] border-[#B8CCC1] text-[#1D352B]'
              : 'bg-[#FDF2F2] border-[#E8C5C5] text-[#7D2424]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 3: ADMIN PASSCODE GATE */}
      {portalTab === 'admin' ? (
        <div className="max-w-xl mx-auto bg-white border border-[#E2DFD7] rounded-lg p-8 space-y-6">
          <div className="flex items-center gap-3 text-[#3E4D48]">
            <Shield className="w-5 h-5" />
            <h2 className="font-display text-2xl font-semibold text-[#181E1C]">
              Acesso Administrativo — Paulo Sega
            </h2>
          </div>

          {adminToken ? (
            <div className="bg-[#EEF3F0] border border-[#B8CCC1] rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1D352B]">
                  Painel Administrativo desbloqueado.
                </p>
                <p className="text-xs text-[#2D4B3D] mt-0.5">
                  Acesse todos os cadastros, contatos e contratos das obras.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-5 py-2.5 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
              >
                Abrir Painel Paulo
              </button>
            </div>
          ) : (
            <form onSubmit={handleAdminPasscodeSubmit} className="space-y-4">
              <p className="text-sm text-[#4A5350] leading-relaxed">
                {adminStatus?.mode === 'unclaimed'
                  ? 'Primeiro acesso administrativo: defina a senha do painel do Paulo (mínimo 6 caracteres) para protegê-lo com criptografia no servidor.'
                  : 'Digite apenas a senha do administrador para abrir o Painel Paulo e visualizar todos os clientes e investidores cadastrados.'}
              </p>

              <div>
                <label
                  htmlFor="portal-admin-passcode"
                  className="block text-xs font-medium text-[#4A5350] mb-1.5"
                >
                  {adminStatus?.mode === 'unclaimed'
                    ? 'Definir Senha do Administrador'
                    : 'Senha do Administrador'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6B7571] absolute left-3.5 top-3" />
                  <input
                    id="portal-admin-passcode"
                    type="password"
                    required
                    minLength={6}
                    maxLength={128}
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Digite a senha administrativa"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={adminBusy}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] disabled:opacity-60 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {adminBusy
                  ? 'Verificando...'
                  : adminStatus?.mode === 'unclaimed'
                    ? 'Ativar Senha e Entrar'
                    : 'Entrar no Painel Paulo'}
              </button>
            </form>
          )}
        </div>
      ) : (
        /* TAB 1 & 2: DIRECT CLIENT OR INVESTOR REGISTRATION (NO EMAIL LOGIN) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Direct Intake Form */}
          <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181E1C] mb-2">
                {portalTab === 'investor'
                  ? 'Cadastro Executivo de Investidor'
                  : 'Cadastro Direto de Cliente & Coleta de Obra'}
              </h2>
              <p className="text-sm text-[#4A5350] leading-relaxed">
                {portalTab === 'investor'
                  ? 'Preencha seus dados sem precisar de login. Sua ficha e contato vão direto para o Painel do Administrador Paulo para retorno.'
                  : 'Informe seus dados completos abaixo sem precisar entrar com conta Google. Tudo vai direto para o painel do Paulo para atendimento e envio do contrato.'}
              </p>
            </div>

            <form onSubmit={handleRegistrationSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    Nome Completo / Razão Social
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    maxLength={140}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex: Marcos Antônio Silva"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    E-mail para Contato
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@empresa.com.br"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    Telefone / WhatsApp
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(47) 99999-0000"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-doc"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    CPF ou CNPJ
                  </label>
                  <input
                    id="reg-doc"
                    type="text"
                    required
                    maxLength={24}
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    placeholder="000.000.000-00"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="reg-city"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    Cidade
                  </label>
                  <input
                    id="reg-city"
                    type="text"
                    required
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-uf"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    Estado (UF)
                  </label>
                  <input
                    id="reg-uf"
                    type="text"
                    required
                    maxLength={2}
                    value={uf}
                    onChange={(e) => setUf(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-cat"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    Empreendimento de Interesse
                  </label>
                  <select
                    id="reg-cat"
                    value={categoryInterest}
                    onChange={(e) =>
                      setCategoryInterest(e.target.value as ProjectCategory)
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  >
                    <option value="casa">Casas &amp; Residências</option>
                    <option value="predio">Prédios &amp; Edifícios</option>
                    <option value="galpao">Galpões Industriais</option>
                    <option value="obra">Obra de Construção Sob Medida</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-project"
                    className="block text-xs font-medium text-[#4A5350] mb-1.5"
                  >
                    Obra / Projeto Referência
                  </label>
                  <select
                    id="reg-project"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {portalTab === 'investor' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-company"
                      className="block text-xs font-medium text-[#4A5350] mb-1.5"
                    >
                      Empresa / Holding (Opcional)
                    </label>
                    <input
                      id="reg-company"
                      type="text"
                      maxLength={120}
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ex: Grupo Litoral Participações"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-capital"
                      className="block text-xs font-medium text-[#4A5350] mb-1.5"
                    >
                      Faixa de Aporte Pretendida
                    </label>
                    <select
                      id="reg-capital"
                      value={capitalRange}
                      onChange={(e) => setCapitalRange(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                    >
                      {CAPITAL_TICKETS.map((ticket) => (
                        <option key={ticket} value={ticket}>
                          {ticket}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="reg-goal"
                  className="block text-xs font-medium text-[#4A5350] mb-1.5"
                >
                  {portalTab === 'investor'
                    ? 'Objetivo de Rentabilidade e Prazo'
                    : 'Detalhes do Terreno, Metragem ou Obra em Andamento'}
                </label>
                <textarea
                  id="reg-goal"
                  rows={3}
                  maxLength={800}
                  value={projectGoal}
                  onChange={(e) => setProjectGoal(e.target.value)}
                  placeholder={
                    portalTab === 'investor'
                      ? 'Busco participação em SPE para prédios em Balneário Camboriú ou galpões logísticos na BR-101.'
                      : 'Tenho terreno de 450 m² em Camboriú / desejo verificar andamento da obra e proposta contratual.'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#6B7571]">
                  Seus dados vão diretamente para o Painel do Administrador Paulo.
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Enviando Cadastro...'
                    : 'Concluir Cadastro e Enviar'}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Investor Simulator or Receipts & Works */}
          <div className="lg:col-span-5 space-y-6">
            {portalTab === 'investor' && (
              <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 sm:p-7 space-y-5">
                <div className="flex items-center gap-2 text-[#3E4D48]">
                  <TrendingUp className="w-4 h-4" />
                  <h3 className="font-display text-2xl font-semibold text-[#181E1C]">
                    Simulador Executivo de Aporte SPE
                  </h3>
                </div>
                <p className="text-xs text-[#5A6662] leading-relaxed">
                  Projeção indicativa para empreendimentos em Balneário
                  Camboriú e galpões logísticos SC (referência média de 28% a.a.).
                </p>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#4A5350]">Capital Aportado</span>
                      <span className="font-mono font-semibold text-[#181E1C] tabular-nums">
                        {formatBRL(simAporte)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={250000}
                      max={5000000}
                      step={50000}
                      value={simAporte}
                      onChange={(e) => setSimAporte(Number(e.target.value))}
                      className="w-full accent-[#3E4D48]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#4A5350]">Horizonte de Obra</span>
                      <span className="font-mono font-semibold text-[#181E1C] tabular-nums">
                        {simPrazoMeses} meses
                      </span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={36}
                      step={3}
                      value={simPrazoMeses}
                      onChange={(e) => setSimPrazoMeses(Number(e.target.value))}
                      className="w-full accent-[#3E4D48]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#E2DFD7]">
                  <div>
                    <span className="block text-xs text-[#6B7571]">
                      Ganho Projetado
                    </span>
                    <span className="font-mono text-lg font-semibold text-[#3E4D48] tabular-nums">
                      + {formatBRL(projectedGain)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#6B7571]">
                      Montante Final Est.
                    </span>
                    <span className="font-mono text-lg font-semibold text-[#181E1C] tabular-nums">
                      {formatBRL(projectedTotal)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[#3E4D48]">
                  <FileText className="w-4 h-4" />
                  <h3 className="font-display text-2xl font-semibold text-[#181E1C]">
                    Obras &amp; Mesa Contratante
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenContractDesk()}
                  className="text-xs font-semibold text-[#3E4D48] hover:underline cursor-pointer"
                >
                  Mesa Contratante →
                </button>
              </div>

              {recentReceipts.length > 0 && (
                <div className="bg-[#EEF3F0] border border-[#B8CCC1] rounded-md p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[#1D352B] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Cadastros enviados nesta sessão ({recentReceipts.length})
                  </p>
                  {recentReceipts.map((r) => (
                    <div
                      key={r.id}
                      className="text-xs text-[#1D352B] border-t border-[#B8CCC1]/60 pt-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{r.fullName}</p>
                        <p className="text-[11px] opacity-85 truncate">
                          {CATEGORY_LABELS[r.categoryInterest]} · {r.city}/{r.uf}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] shrink-0">
                        {r.id}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Ongoing SEGA Works Status Snapshot */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#181E1C]">
                  <Building2 className="w-3.5 h-3.5 text-[#3E4D48]" />
                  <span>Obras em Andamento SEGA (Resumo)</span>
                </div>
                <div className="space-y-2.5">
                  {projects.slice(0, 4).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#181E1C] truncate">
                          {p.title}
                        </p>
                        <p className="text-[#6B7571] truncate">
                          {STAGE_LABELS[p.status]}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#3E4D48] tabular-nums shrink-0">
                        {p.progressPercent}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
