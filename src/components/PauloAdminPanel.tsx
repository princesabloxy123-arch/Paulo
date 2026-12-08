import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Database,
  FileCheck2,
  LogIn,
  Plus,
  Users,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONTRACT_STATUS_LABELS,
  SEGA_BASE_PROJECTS,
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
  truncateText,
} from '../lib/firebase';
import {
  ClientDirectoryRow,
  ContractRecord,
  ContractStatus,
  InquiryRecord,
  InquiryStatus,
  ProjectCategory,
  ProjectItem,
  ProjectStage,
  UserPrivateInfo,
  UserProfile,
} from '../types/sega';

interface PauloAdminPanelProps {
  currentUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  projects: ProjectItem[];
  onRefreshProjects: () => Promise<void>;
  onOpenContractDesk: (project?: ProjectItem) => void;
  onDirectoryLoaded: (rows: ClientDirectoryRow[]) => void;
}

export const PauloAdminPanel: React.FC<PauloAdminPanelProps> = ({
  currentUser,
  authReady,
  isAdmin,
  projects,
  onRefreshProjects,
  onOpenContractDesk,
  onDirectoryLoaded,
}) => {
  const [adminTab, setAdminTab] = useState<'obras' | 'clientes' | 'contratos'>(
    'obras'
  );
  const [directory, setDirectory] = useState<ClientDirectoryRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [leadFilter, setLeadFilter] = useState<'all' | 'cliente' | 'investidor'>(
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

  async function loadAdminData() {
    if (!authReady || !currentUser || !isAdmin) return;
    setLoading(true);
    try {
      let usersSnap;
      try {
        usersSnap = await getDocs(query(collection(db, 'users'), limit(50)));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }

      const dirRows: ClientDirectoryRow[] = [];
      if (usersSnap) {
        for (const uDoc of usersSnap.docs) {
          const profile = uDoc.data() as UserProfile;
          let priv: UserPrivateInfo | null = null;
          try {
            const pSnap = await getDoc(
              doc(db, 'users', profile.uid, 'private', 'info')
            );
            if (pSnap.exists()) {
              priv = pSnap.data() as UserPrivateInfo;
            }
          } catch (error) {
            handleFirestoreError(
              error,
              OperationType.GET,
              `users/${profile.uid}/private/info`
            );
          }
          dirRows.push({ profile, privateInfo: priv });
        }
      }
      setDirectory(dirRows);
      onDirectoryLoaded(dirRows);

      let inqSnap;
      try {
        inqSnap = await getDocs(
          query(
            collection(db, 'inquiries'),
            orderBy('createdAt', 'desc'),
            limit(50)
          )
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      }
      if (inqSnap) {
        setInquiries(inqSnap.docs.map((d) => d.data() as InquiryRecord));
      }

      let ctrSnap;
      try {
        ctrSnap = await getDocs(
          query(
            collection(db, 'contracts'),
            orderBy('createdAt', 'desc'),
            limit(50)
          )
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'contracts');
      }
      if (ctrSnap) {
        setContracts(ctrSnap.docs.map((d) => d.data() as ContractRecord));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, currentUser?.uid, isAdmin]);

  async function handlePublishBaseCatalog() {
    setActionBusy(true);
    setFeedback(null);
    try {
      const existingIds = new Set(
        projects.filter((p) => !p.isCatalogFallback).map((p) => p.id)
      );
      const toSeed = SEGA_BASE_PROJECTS.filter((p) => !existingIds.has(p.id));
      if (toSeed.length === 0) {
        setFeedback('Todas as obras base já estão sincronizadas no Firestore.');
        return;
      }

      const batch = writeBatch(db);
      for (const proj of toSeed) {
        const ref = doc(db, 'projects', proj.id);
        batch.set(ref, {
          id: proj.id,
          title: truncateText(proj.title, 140),
          category: proj.category,
          location: truncateText(proj.location, 120),
          status: proj.status,
          progressPercent: proj.progressPercent,
          areaM2: proj.areaM2,
          estimatedValue: proj.estimatedValue,
          expectedRoiPercent: proj.expectedRoiPercent ?? 25,
          durationDays: proj.durationDays,
          summary: truncateText(proj.summary, 1200),
          specs: truncateText(proj.specs, 600),
          imageUrl: proj.imageUrl ?? '',
          videoUrl: proj.videoUrl ?? '',
          featured: proj.featured,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'projects');
      }
      await onRefreshProjects();
      setFeedback(
        `${toSeed.length} empreendimentos base sincronizados no banco de dados.`
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (newTitle.trim().length < 3 || newSummary.trim().length < 10) {
      setFeedback('Informe título e descrição detalhada da obra.');
      return;
    }

    setActionBusy(true);
    setFeedback(null);
    try {
      const id = sanitizeId(`sega-${newCategory}-${Date.now()}`);
      const ref = doc(db, 'projects', id);
      try {
        await setDoc(ref, {
          id,
          title: truncateText(newTitle, 140),
          category: newCategory,
          location: truncateText(newLocation, 120),
          status: 'planejamento',
          progressPercent: 10,
          areaM2: Number(newAreaM2),
          estimatedValue: Number(newValue),
          expectedRoiPercent: Number(newRoi),
          durationDays: Number(newDays),
          summary: truncateText(newSummary, 1200),
          specs: truncateText(newSpecs, 600),
          imageUrl: '',
          videoUrl: '',
          featured: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `projects/${id}`);
      }

      setNewTitle('');
      setNewSummary('');
      setShowNewProject(false);
      await onRefreshProjects();
      setFeedback('Novo empreendimento cadastrado no portfólio SEGA.');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleUpdateProjectProgress(
    project: ProjectItem,
    nextStage: ProjectStage,
    nextProgress: number
  ) {
    setActionBusy(true);
    setFeedback(null);
    try {
      const ref = doc(db, 'projects', project.id);
      if (project.isCatalogFallback) {
        try {
          await setDoc(ref, {
            id: project.id,
            title: truncateText(project.title, 140),
            category: project.category,
            location: truncateText(project.location, 120),
            status: nextStage,
            progressPercent: nextProgress,
            areaM2: project.areaM2,
            estimatedValue: project.estimatedValue,
            expectedRoiPercent: project.expectedRoiPercent ?? 25,
            durationDays: project.durationDays,
            summary: truncateText(project.summary, 1200),
            specs: truncateText(project.specs, 600),
            imageUrl: project.imageUrl ?? '',
            videoUrl: project.videoUrl ?? '',
            featured: project.featured,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `projects/${project.id}`
          );
        }
      } else {
        try {
          await updateDoc(ref, {
            status: nextStage,
            progressPercent: nextProgress,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.UPDATE,
            `projects/${project.id}`
          );
        }
      }

      await onRefreshProjects();
      setFeedback(`Andamento da obra "${project.title}" atualizado para ${nextProgress}%.`);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleUpdateInquiryStatus(
    inquiry: InquiryRecord,
    nextStatus: InquiryStatus
  ) {
    setActionBusy(true);
    try {
      const ref = doc(db, 'inquiries', inquiry.id);
      try {
        await updateDoc(ref, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `inquiries/${inquiry.id}`
        );
      }
      setInquiries((prev) =>
        prev.map((i) => (i.id === inquiry.id ? { ...i, status: nextStatus } : i))
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleUpdateContractStatus(
    contract: ContractRecord,
    nextStatus: ContractStatus
  ) {
    setActionBusy(true);
    setFeedback(null);
    try {
      const ref = doc(db, 'contracts', contract.id);
      try {
        await updateDoc(ref, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `contracts/${contract.id}`
        );
      }
      setContracts((prev) =>
        prev.map((c) => (c.id === contract.id ? { ...c, status: nextStatus } : c))
      );
      setFeedback(
        `Status do contrato "${contract.projectTitle}" atualizado para ${CONTRACT_STATUS_LABELS[nextStatus]}.`
      );
    } finally {
      setActionBusy(false);
    }
  }

  if (!currentUser || !isAdmin) {
    return (
      <section className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-8 space-y-5">
          <p className="text-xs font-medium text-[#8C6D46]">
            Área Restrita da Diretoria
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#181E1C]">
            Painel Administrativo — Paulo Sega
          </h1>
          <p className="text-sm text-[#4A5350] leading-relaxed">
            Faça login com a conta Google autorizada da administração (
            <span className="font-mono">{ADMIN_EMAIL}</span>) para gerenciar
            empreendimentos, visualizar os cadastros de clientes e investidores
            e realizar o fechamento contratual das obras.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Entrar como Administrador (Paulo)
          </button>
        </div>
      </section>
    );
  }

  const totalVGV = projects.reduce((sum, p) => sum + p.estimatedValue, 0);
  const closedContractsCount = contracts.filter(
    (c) => c.status === 'obra_fechada' || c.status === 'encerrado'
  ).length;

  const filteredInquiries =
    leadFilter === 'all'
      ? inquiries
      : inquiries.filter((inq) => inq.leadType === leadFilter);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5A6662] mb-2">
            Gestão Executiva SEGA · {currentUser.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181E1C]">
            Painel Administrativo Paulo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handlePublishBaseCatalog()}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#D4CFC4] bg-white text-xs font-medium text-[#181E1C] rounded-md hover:bg-[#EFECE6] cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            Sincronizar Obras Base
          </button>
          <button
            type="button"
            onClick={() => onOpenContractDesk()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Abrir Mesa Contratante
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
          <p className="text-xs text-[#5A6662] mb-1">
            Clientes &amp; Investidores
          </p>
          <p className="font-mono text-2xl font-semibold text-[#181E1C] tabular-nums">
            {directory.length} cadastros · {inquiries.length} fichas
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
          aria-selected={adminTab === 'clientes'}
          onClick={() => setAdminTab('clientes')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border-[3px] transition-colors cursor-pointer ${
            adminTab === 'clientes'
              ? 'bg-white text-[#181E1C] font-semibold border-[#3E4D48]'
              : 'bg-[#FAF9F6] text-[#5A6662] border-[#6E7573] hover:text-[#181E1C]'
          }`}
        >
          <span>Clientes &amp; Investidores Captados</span>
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
          <span>Contratos &amp; Fechamento de Obra</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* TAB 1: OBRAS */}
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

      {/* TAB 2: CLIENTES & INVESTIDORES */}
      {adminTab === 'clientes' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#181E1C] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#3E4D48]" />
              Diretório de Usuários Cadastrados ({directory.length})
            </h2>

            {loading ? (
              <div className="h-24 bg-[#EFECE6] rounded-lg animate-pulse" />
            ) : directory.length === 0 ? (
              <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 text-sm text-[#5A6662]">
                Nenhum cliente ou investidor concluiu o cadastro ainda.
              </div>
            ) : (
              <div className="bg-white border border-[#E2DFD7] rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2DFD7] bg-[#FAF9F6] text-[#5A6662]">
                      <th className="py-3 px-4 font-semibold">Nome</th>
                      <th className="py-3 px-4 font-semibold">Perfil</th>
                      <th className="py-3 px-4 font-semibold">CPF / CNPJ</th>
                      <th className="py-3 px-4 font-semibold">Telefone / Email</th>
                      <th className="py-3 px-4 font-semibold">Cidade / Interesse</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DFD7]">
                    {directory.map((row) => (
                      <tr key={row.profile.uid} className="hover:bg-[#FAF9F6]">
                        <td className="py-3 px-4 font-semibold text-[#181E1C]">
                          {row.profile.displayName}
                        </td>
                        <td className="py-3 px-4">
                          {row.profile.accountType === 'investor'
                            ? 'Investidor'
                            : 'Cliente'}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {row.privateInfo?.documentNumber ?? '—'}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-mono">
                            {row.privateInfo?.phone ?? '—'}
                          </p>
                          <p className="text-[#6B7571]">
                            {row.privateInfo?.email ?? '—'}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p>
                            {row.profile.city}/{row.profile.uf}
                          </p>
                          <p className="text-[#6B7571]">
                            {CATEGORY_LABELS[row.profile.interestCategory]}
                            {row.privateInfo?.capitalRange
                              ? ` · ${row.privateInfo.capitalRange}`
                              : ''}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-[#181E1C]">
                Fichas de Captação &amp; Solicitações ({filteredInquiries.length})
              </h2>
              <div className="flex items-center gap-1.5 p-1.5 bg-[#EFECE6] rounded-md border-[3px] border-[#6E7573] text-xs">
                {(['all', 'cliente', 'investidor'] as const).map((f) => (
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
                        : f === 'cliente'
                          ? 'Clientes'
                          : 'Investidores'}
                    </span>
                    <ChevronDown className="w-3 h-3 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 text-sm text-[#5A6662]">
                Nenhuma ficha de captação recebida nesta categoria ainda.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="bg-white border border-[#E2DFD7] rounded-lg p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#8C6D46] font-medium">
                          {inq.leadType === 'investidor'
                            ? 'Investidor'
                            : 'Cliente'}{' '}
                          · {CATEGORY_LABELS[inq.categoryInterest]}
                        </p>
                        <h3 className="text-base font-semibold text-[#181E1C]">
                          {inq.fullName}
                        </h3>
                      </div>
                      <select
                        value={inq.status}
                        disabled={actionBusy}
                        onChange={(e) =>
                          void handleUpdateInquiryStatus(
                            inq,
                            e.target.value as InquiryStatus
                          )
                        }
                        className="px-2 py-1 text-xs border border-[#D4CFC4] rounded bg-white"
                      >
                        <option value="novo">Novo</option>
                        <option value="em_analise">Em Análise</option>
                        <option value="contratado">Contratado</option>
                      </select>
                    </div>

                    <div className="text-xs text-[#4A5350] space-y-1">
                      <p className="font-mono">
                        {inq.phone} · {inq.email}
                      </p>
                      <p className="font-mono">
                        CPF/CNPJ: {inq.documentNumber} · {inq.city}
                      </p>
                      {inq.capitalTicket && (
                        <p className="font-medium text-[#3E4D48]">
                          Aporte Pretendido: {inq.capitalTicket}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-[#4A5350] bg-[#FAF9F6] border border-[#E2DFD7] rounded p-3 leading-relaxed">
                      {inq.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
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
