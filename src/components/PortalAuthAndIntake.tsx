import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  FileText,
  LogIn,
  LogOut,
  Shield,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONTRACT_STATUS_LABELS,
  STAGE_LABELS,
} from '../data/segaCatalog';
import {
  ADMIN_EMAIL,
  db,
  formatBRL,
  handleFirestoreError,
  OperationType,
  sanitizeId,
  signInWithGoogle,
  signOutUser,
  truncateText,
} from '../lib/firebase';
import {
  AccountType,
  ContractRecord,
  InquiryRecord,
  ProjectCategory,
  ProjectItem,
  UserPrivateInfo,
  UserProfile,
} from '../types/sega';

interface PortalAuthAndIntakeProps {
  currentUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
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

export const PortalAuthAndIntake: React.FC<PortalAuthAndIntakeProps> = ({
  currentUser,
  authReady,
  isAdmin,
  initialTab = 'client',
  preselectedProject,
  projects,
  onGoToAdmin,
  onOpenContractDesk,
}) => {
  const [portalTab, setPortalTab] = useState<'client' | 'investor' | 'admin'>(
    initialTab
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [myContracts, setMyContracts] = useState<ContractRecord[]>([]);
  const [myInquiries, setMyInquiries] = useState<InquiryRecord[]>([]);
  const [loadingUser, setLoadingUser] = useState(false);

  // Registration / Intake form state
  const [fullName, setFullName] = useState('');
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

  // Load authenticated user's profile, private info, contracts, and inquiries
  useEffect(() => {
    if (!authReady || !currentUser) {
      setProfile(null);
      setPrivateInfo(null);
      setMyContracts([]);
      setMyInquiries([]);
      return;
    }

    let cancelled = false;
    async function loadAccountData() {
      if (!currentUser) return;
      setLoadingUser(true);
      try {
        const uid = currentUser.uid;
        const profileRef = doc(db, 'users', uid);
        const privateRef = doc(db, 'users', uid, 'private', 'info');

        let profileSnap;
        try {
          profileSnap = await getDoc(profileRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        }

        let privateSnap;
        try {
          privateSnap = await getDoc(privateRef);
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.GET,
            `users/${uid}/private/info`
          );
        }

        const contractsQuery = query(
          collection(db, 'contracts'),
          where('clientUid', '==', uid),
          limit(30)
        );
        let contractsSnap;
        try {
          contractsSnap = await getDocs(contractsQuery);
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'contracts');
        }

        const inquiriesQuery = query(
          collection(db, 'inquiries'),
          where('submittedByUid', '==', uid),
          limit(30)
        );
        let inquiriesSnap;
        try {
          inquiriesSnap = await getDocs(inquiriesQuery);
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'inquiries');
        }

        if (cancelled) return;

        if (profileSnap && profileSnap.exists()) {
          const pData = profileSnap.data() as UserProfile;
          setProfile(pData);
          setFullName(pData.displayName);
          setCity(pData.city);
          setUf(pData.uf);
          setCategoryInterest(pData.interestCategory);
        } else {
          setProfile(null);
          setFullName(currentUser.displayName ?? '');
        }

        if (privateSnap && privateSnap.exists()) {
          const priv = privateSnap.data() as UserPrivateInfo;
          setPrivateInfo(priv);
          setPhone(priv.phone);
          setDocumentNumber(priv.documentNumber);
          setCompanyName(priv.companyName ?? '');
          if (priv.capitalRange) setCapitalRange(priv.capitalRange);
          setProjectGoal(priv.projectGoal ?? '');
        }

        if (contractsSnap) {
          setMyContracts(
            contractsSnap.docs.map((d) => d.data() as ContractRecord)
          );
        }
        if (inquiriesSnap) {
          setMyInquiries(
            inquiriesSnap.docs.map((d) => d.data() as InquiryRecord)
          );
        }
      } finally {
        if (!cancelled) setLoadingUser(false);
      }
    }

    void loadAccountData();
    return () => {
      cancelled = true;
    };
  }, [authReady, currentUser]);

  async function handleGoogleLogin() {
    setFeedback(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Não foi possível autenticar com o Google.',
      });
    }
  }

  async function handleRegistrationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!currentUser) {
      await handleGoogleLogin();
      return;
    }

    const cleanName = truncateText(fullName, 120);
    const cleanDoc = truncateText(documentNumber, 20);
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

    if (cleanUf.length !== 2) {
      setFeedback({
        type: 'error',
        text: 'Informe a sigla UF com 2 letras (ex: SC).',
      });
      return;
    }

    const accountType: AccountType =
      portalTab === 'investor' ? 'investor' : 'client';
    const uid = currentUser.uid;
    const email = truncateText(currentUser.email ?? 'contato@sega.com.br', 160);
    const goalText = truncateText(
      projectGoal ||
        `Interesse em ${CATEGORY_LABELS[categoryInterest]} na região de ${cleanCity}/${cleanUf}.`,
      500
    );

    setSubmitting(true);
    try {
      const profileRef = doc(db, 'users', uid);
      const profileExists = Boolean(profile);

      if (profileExists) {
        try {
          await updateDoc(profileRef, {
            displayName: cleanName,
            accountType,
            city: cleanCity,
            uf: cleanUf,
            interestCategory: categoryInterest,
            onboardingCompleted: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      } else {
        try {
          await setDoc(profileRef, {
            uid,
            displayName: cleanName,
            accountType,
            city: cleanCity,
            uf: cleanUf,
            interestCategory: categoryInterest,
            onboardingCompleted: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
        }
      }

      const privateRef = doc(db, 'users', uid, 'private', 'info');
      try {
        await setDoc(privateRef, {
          uid,
          email,
          phone: cleanPhone,
          documentNumber: cleanDoc,
          companyName: truncateText(companyName, 120),
          capitalRange:
            accountType === 'investor' ? truncateText(capitalRange, 80) : '',
          projectGoal: goalText,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `users/${uid}/private/info`
        );
      }

      const inquiryId = sanitizeId(`inq-${uid}-${Date.now()}`);
      const inquiryRef = doc(db, 'inquiries', inquiryId);
      const inquiryPayload: Record<string, unknown> = {
        id: inquiryId,
        submittedByUid: uid,
        fullName: cleanName,
        email,
        phone: cleanPhone,
        documentNumber: cleanDoc,
        leadType: accountType === 'investor' ? 'investidor' : 'cliente',
        categoryInterest,
        city: truncateText(`${cleanCity} / ${cleanUf}`, 100),
        message: truncateText(goalText, 1500),
        status: 'novo',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (accountType === 'investor') {
        inquiryPayload.capitalTicket = truncateText(capitalRange, 80);
      }
      if (selectedProjectId) {
        inquiryPayload.projectId = sanitizeId(selectedProjectId);
      }

      try {
        await setDoc(inquiryRef, inquiryPayload);
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `inquiries/${inquiryId}`
        );
      }

      setProfile({
        uid,
        displayName: cleanName,
        accountType,
        city: cleanCity,
        uf: cleanUf,
        interestCategory: categoryInterest,
        onboardingCompleted: true,
      });
      setPrivateInfo({
        uid,
        email,
        phone: cleanPhone,
        documentNumber: cleanDoc,
        companyName,
        capitalRange,
        projectGoal: goalText,
      });

      const refreshedInquiries = await getDocs(
        query(
          collection(db, 'inquiries'),
          where('submittedByUid', '==', uid),
          limit(30)
        )
      );
      setMyInquiries(
        refreshedInquiries.docs.map((d) => d.data() as InquiryRecord)
      );

      setFeedback({
        type: 'success',
        text:
          accountType === 'investor'
            ? 'Cadastro de Investidor registrado com sucesso. Seus dados foram encaminhados à diretoria do Paulo para estruturação de cota.'
            : 'Cadastro de Cliente salvo com sucesso. Você já pode acompanhar obras em andamento e seus contratos abaixo.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClientAcceptContract(contract: ContractRecord) {
    if (!currentUser) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const ref = doc(db, 'contracts', contract.id);
      try {
        await updateDoc(ref, {
          status: 'assinado_cliente',
          clientAcceptedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `contracts/${contract.id}`
        );
      }

      setMyContracts((prev) =>
        prev.map((c) =>
          c.id === contract.id ? { ...c, status: 'assinado_cliente' } : c
        )
      );
      setFeedback({
        type: 'success',
        text: `Contrato "${contract.projectTitle}" assinado digitalmente. Paulo realizará o fechamento final da obra.`,
      });
    } finally {
      setSubmitting(false);
    }
  }

  // ROI projection math for Balneário Camboriú SPE
  const annualRate = 0.28; // 28% a.a. média estimada em incorporação Litoral Norte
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
            Acesso Executivo · Captação &amp; Acompanhamento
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
            <span>Login Painel Paulo</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Authenticated Bar */}
      {currentUser && (
        <div className="bg-white border border-[#E2DFD7] rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <UserCheck className="w-4 h-4 text-[#3E4D48] shrink-0" />
            <div>
              <span className="font-semibold text-[#181E1C]">
                {profile?.displayName || currentUser.displayName || 'Usuário'}
              </span>
              <span className="text-[#5A6662] mx-2" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#5A6662] font-mono">
                {currentUser.email}
              </span>
              {isAdmin && (
                <>
                  <span className="text-[#5A6662] mx-2" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-semibold text-[#8C6D46]">
                    Administrador Autorizado (Paulo)
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-3.5 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
              >
                Abrir Painel Paulo
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D4CFC4] text-xs font-medium text-[#181E1C] rounded-md hover:bg-[#EFECE6] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      )}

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

      {/* TAB 3: ADMIN LOGIN GATE */}
      {portalTab === 'admin' ? (
        <div className="max-w-2xl mx-auto bg-white border border-[#E2DFD7] rounded-lg p-8 space-y-6">
          <div className="flex items-center gap-3 text-[#3E4D48]">
            <Shield className="w-5 h-5" />
            <h2 className="font-display text-2xl font-semibold text-[#181E1C]">
              Acesso Administrativo — Paulo Sega
            </h2>
          </div>
          <p className="text-sm text-[#4A5350] leading-relaxed">
            O Painel Administrativo permite cadastrar novas obras, atualizar o
            andamento físico de casas, prédios e galpões, visualizar a ficha
            completa de clientes e investidores captados e realizar o fechamento
            de contratos na Mesa Contratante.
          </p>

          {!currentUser ? (
            <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded-md p-5 space-y-4">
              <p className="text-xs text-[#5A6662]">
                Autentique-se com a conta Google autorizada da diretoria (
                <span className="font-mono">{ADMIN_EMAIL}</span>).
              </p>
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Entrar com Google no Painel Paulo
              </button>
            </div>
          ) : isAdmin ? (
            <div className="bg-[#EEF3F0] border border-[#B8CCC1] rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1D352B]">
                  Sessão administrativa validada.
                </p>
                <p className="text-xs text-[#2D4B3D] mt-0.5">
                  Você está autenticado como {currentUser.email}.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-5 py-2.5 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
              >
                Acessar Painel Administrativo
              </button>
            </div>
          ) : (
            <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded-md p-5 space-y-3">
              <p className="text-sm text-[#181E1C] font-medium">
                A conta conectada ({currentUser.email}) possui perfil de{' '}
                {profile?.accountType === 'investor' ? 'Investidor' : 'Cliente'}.
              </p>
              <p className="text-xs text-[#5A6662]">
                Para acessar o painel do Paulo, saia e entre com a conta
                administrativa ({ADMIN_EMAIL}).
              </p>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-4 py-2 border border-[#D4CFC4] text-xs font-medium text-[#181E1C] rounded-md hover:bg-[#EFECE6] cursor-pointer"
              >
                Trocar Conta Google
              </button>
            </div>
          )}
        </div>
      ) : (
        /* TAB 1 & 2: CLIENT OR INVESTOR REGISTRATION + TRACKING */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Intake Form */}
          <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181E1C] mb-2">
                {portalTab === 'investor'
                  ? 'Cadastro Executivo de Investidor'
                  : 'Cadastro de Cliente & Coleta de Obra'}
              </h2>
              <p className="text-sm text-[#4A5350] leading-relaxed">
                {portalTab === 'investor'
                  ? 'Informe seu perfil de capital e interesse em incorporações ou galpões em Santa Catarina para receber os dossiês de cota SPE.'
                  : 'Preencha seus dados completos para vincular seu cadastro às nossas obras em andamento, acompanhar medições e acessar seus contratos.'}
              </p>
            </div>

            {!currentUser ? (
              <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded-md p-6 space-y-4">
                <p className="text-sm text-[#181E1C] font-medium">
                  1. Entre com sua conta Google para validar sua identidade e
                  proteger seus dados e contratos.
                </p>
                <button
                  type="button"
                  onClick={() => void handleGoogleLogin()}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  {portalTab === 'investor'
                    ? 'Entrar com Google como Investidor'
                    : 'Entrar com Google como Cliente'}
                </button>
              </div>
            ) : (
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
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex: Marcos Antônio Silva"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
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
                      maxLength={20}
                      value={documentNumber}
                      onChange={(e) => setDocumentNumber(e.target.value)}
                      placeholder="000.000.000-00"
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    maxLength={500}
                    value={projectGoal}
                    onChange={(e) => setProjectGoal(e.target.value)}
                    placeholder={
                      portalTab === 'investor'
                        ? 'Busco participação em SPE para prédios em Balneário Camboriú ou galpões logísticos na BR-101.'
                        : 'Tenho terreno de 450 m² em Camboriú / desejo verificar andamento da minha obra e minuta contratual.'
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[#6B7571]">
                    Dados protegidos por regra de sigilo pessoal no Firestore.
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting
                      ? 'Salvando Cadastro...'
                      : profile?.onboardingCompleted
                        ? 'Atualizar Cadastro e Enviar Solicitação'
                        : 'Concluir Cadastro Executivo'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Investor Simulator or Client Obras & Contracts */}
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

            {/* Client Contracts & Obras em Andamento Panel */}
            <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[#3E4D48]">
                  <FileText className="w-4 h-4" />
                  <h3 className="font-display text-2xl font-semibold text-[#181E1C]">
                    Meus Contratos &amp; Obras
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

              {loadingUser ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-14 bg-[#EFECE6] rounded" />
                  <div className="h-14 bg-[#EFECE6] rounded" />
                </div>
              ) : !currentUser ? (
                <p className="text-xs text-[#5A6662] leading-relaxed">
                  Entre com sua conta Google ao lado para consultar seus contratos
                  vinculados, assinar minutas e acompanhar o andamento físico das
                  obras da SEGA.
                </p>
              ) : myContracts.length === 0 ? (
                <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded-md p-4 space-y-2">
                  <p className="text-xs font-medium text-[#181E1C]">
                    Nenhum contrato formal vinculado ao seu usuário ainda.
                  </p>
                  <p className="text-xs text-[#5A6662]">
                    {privateInfo
                      ? `Seu cadastro (${privateInfo.documentNumber}) já está ativo. Você pode simular e enviar sua minuta na Mesa Contratante.`
                      : 'Conclua seu cadastro ao lado ou abra a Mesa Contratante para iniciar o fechamento de obra.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myContracts.map((contract) => (
                    <div
                      key={contract.id}
                      className="p-4 bg-[#FAF9F6] border border-[#E2DFD7] rounded-md space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#181E1C]">
                            {contract.projectTitle}
                          </p>
                          <p className="text-xs text-[#5A6662]">
                            {CONTRACT_STATUS_LABELS[contract.status]}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#181E1C] tabular-nums">
                          {formatBRL(contract.totalValue)}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5350]">
                        Prazo: {contract.executionDays} dias ·{' '}
                        {contract.clauseIds.length} cláusulas legais
                      </p>
                      {contract.status === 'aguardando_cliente' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleClientAcceptContract(contract)}
                          className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3E4D48] text-white text-xs font-medium rounded hover:bg-[#2E3A36] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Assinar e Aceitar Contrato
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Ongoing SEGA Works Status Snapshot */}
              <div className="pt-4 border-t border-[#E2DFD7] space-y-3">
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

              {myInquiries.length > 0 && (
                <div className="pt-4 border-t border-[#E2DFD7] space-y-2">
                  <p className="text-xs font-semibold text-[#181E1C]">
                    Solicitações Enviadas ({myInquiries.length})
                  </p>
                  {myInquiries.slice(0, 3).map((inq) => (
                    <div
                      key={inq.id}
                      className="text-xs text-[#4A5350] flex items-center justify-between gap-2"
                    >
                      <span className="truncate">
                        {CATEGORY_LABELS[inq.categoryInterest]} · {inq.city}
                      </span>
                      <span className="font-mono uppercase text-[11px] text-[#8C6D46] shrink-0">
                        {inq.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
