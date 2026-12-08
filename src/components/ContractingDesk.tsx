import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  CheckSquare,
  FileCheck2,
  Printer,
  Scale,
  Square,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  SEGA_CONTACT,
  SEGA_LEGAL_CLAUSES,
} from '../data/segaCatalog';
import {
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
  ContractStatus,
  ProjectItem,
} from '../types/sega';

interface ContractingDeskProps {
  currentUser: User | null;
  isAdmin: boolean;
  projects: ProjectItem[];
  selectedProject: ProjectItem | null;
  clientDirectory?: ClientDirectoryRow[];
  onContractSaved: () => void;
}

export const ContractingDesk: React.FC<ContractingDeskProps> = ({
  currentUser,
  isAdmin,
  projects,
  selectedProject,
  clientDirectory = [],
  onContractSaved,
}) => {
  const [projectId, setProjectId] = useState(
    selectedProject?.id ?? projects[0]?.id ?? ''
  );
  const currentProject =
    projects.find((p) => p.id === projectId) ?? projects[0] ?? null;

  const [selectedClientUid, setSelectedClientUid] = useState(
    currentUser?.uid ?? ''
  );
  const [clientName, setClientName] = useState(
    currentUser?.displayName ?? 'Empreendedor / Contratante'
  );
  const [clientDocument, setClientDocument] = useState('000.000.000-00');
  const [totalValue, setTotalValue] = useState<number>(
    currentProject?.estimatedValue ?? 540000
  );
  const [executionDays, setExecutionDays] = useState<number>(
    currentProject?.durationDays ?? 45
  );
  const [paymentTerms, setPaymentTerms] = useState(
    '30% na assinatura da mesa contratante, 40% na conclusão da montagem estrutural e 30% na entrega das chaves.'
  );
  const [selectedClauseIds, setSelectedClauseIds] = useState<string[]>(() =>
    SEGA_LEGAL_CLAUSES.map((c) => c.id)
  );
  const [customClausesText, setCustomClausesText] = useState(
    'Parágrafo Único: A SEGA Empreendimentos Imobiliários entregará a respectiva ART de execução devidamente quitada antes da mobilização de canteiro.'
  );
  const [adminTargetStatus, setAdminTargetStatus] =
    useState<ContractStatus>('aguardando_cliente');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (selectedProject) {
      setProjectId(selectedProject.id);
      setTotalValue(selectedProject.estimatedValue);
      setExecutionDays(selectedProject.durationDays);
    }
  }, [selectedProject]);

  useEffect(() => {
    if (currentUser && !isAdmin) {
      setSelectedClientUid(currentUser.uid);
      if (currentUser.displayName) setClientName(currentUser.displayName);
    }
  }, [currentUser, isAdmin]);

  function handleProjectChange(newId: string) {
    setProjectId(newId);
    const found = projects.find((p) => p.id === newId);
    if (found) {
      setTotalValue(found.estimatedValue);
      setExecutionDays(found.durationDays);
      const recommended = SEGA_LEGAL_CLAUSES.filter((cl) =>
        cl.applicableTo.includes(found.category)
      ).map((cl) => cl.id);
      setSelectedClauseIds(recommended);
    }
  }

  function handleSelectClientFromDirectory(uid: string) {
    setSelectedClientUid(uid);
    const match = clientDirectory.find((row) => row.profile.uid === uid);
    if (match) {
      setClientName(match.profile.displayName);
      if (match.privateInfo?.documentNumber) {
        setClientDocument(match.privateInfo.documentNumber);
      }
    }
  }

  function toggleClause(clauseId: string) {
    setSelectedClauseIds((prev) => {
      if (prev.includes(clauseId)) {
        if (prev.length === 1) return prev; // Keep at least 1 clause per security blueprint
        return prev.filter((id) => id !== clauseId);
      }
      if (prev.length >= 15) return prev;
      return [...prev, clauseId];
    });
  }

  const activeClauses = SEGA_LEGAL_CLAUSES.filter((c) =>
    selectedClauseIds.includes(c.id)
  );

  async function ensureProjectInFirestore(project: ProjectItem): Promise<boolean> {
    const projRef = doc(db, 'projects', project.id);
    const snap = await getDoc(projRef);
    if (snap.exists()) return true;

    if (!isAdmin) return false;

    try {
      await setDoc(projRef, {
        id: project.id,
        title: truncateText(project.title, 140),
        category: project.category,
        location: truncateText(project.location, 120),
        status: project.status,
        progressPercent: project.progressPercent,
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
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `projects/${project.id}`);
    }
  }

  async function handleSaveContract() {
    setFeedback(null);
    if (!currentProject) return;

    if (!currentUser) {
      try {
        await signInWithGoogle();
      } catch {
        setFeedback({
          type: 'error',
          text: 'Autentique-se com Google para salvar ou formalizar o contrato.',
        });
      }
      return;
    }

    const cleanClientName = truncateText(clientName, 140);
    const cleanClientDoc = truncateText(clientDocument, 24);
    const cleanPayment = truncateText(paymentTerms, 400);

    if (cleanClientName.length < 2 || cleanClientDoc.length < 11) {
      setFeedback({
        type: 'error',
        text: 'Informe o nome completo do contratante e um CPF/CNPJ válido (mínimo 11 caracteres).',
      });
      return;
    }

    setSaving(true);
    try {
      const projectInDb = await ensureProjectInFirestore(currentProject);

      if (projectInDb) {
        const contractId = sanitizeId(
          `ctr-${currentProject.id.slice(0, 20)}-${Date.now()}`
        );
        const targetUid = sanitizeId(
          isAdmin && selectedClientUid ? selectedClientUid : currentUser.uid
        );
        const targetStatus: ContractStatus = isAdmin
          ? adminTargetStatus
          : 'aguardando_cliente';

        const contractRef = doc(db, 'contracts', contractId);
        try {
          await setDoc(contractRef, {
            id: contractId,
            projectId: currentProject.id,
            projectTitle: truncateText(currentProject.title, 140),
            category: currentProject.category,
            clientUid: targetUid,
            clientName: cleanClientName,
            clientDocument: cleanClientDoc,
            totalValue: Number(totalValue),
            paymentTerms: cleanPayment,
            executionDays: Number(executionDays),
            status: targetStatus,
            clauseIds: selectedClauseIds.slice(0, 15),
            customClausesText: truncateText(customClausesText, 6000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `contracts/${contractId}`
          );
        }

        setFeedback({
          type: 'success',
          text: isAdmin
            ? `Contrato formalizado (${contractId}) com ${activeClauses.length} cláusulas legais.`
            : 'Proposta contratual enviada para a Mesa Contratante do Paulo. Você já pode visualizá-la em Meus Contratos.',
        });
        onContractSaved();
      } else {
        // Fallback for non-admin when catalog item has not yet been published to Firestore /projects:
        // Submit a complete contract dossier to /inquiries so Paulo can formalize it in 1 click.
        const inquiryId = sanitizeId(`ctr-req-${Date.now()}`);
        const inquiryRef = doc(db, 'inquiries', inquiryId);
        const clauseTitles = activeClauses.map((c) => c.numberLabel).join(', ');
        try {
          await setDoc(inquiryRef, {
            id: inquiryId,
            submittedByUid: currentUser.uid,
            fullName: cleanClientName,
            email: truncateText(
              currentUser.email ?? 'cliente@sega.com.br',
              160
            ),
            phone: '(47) 99999-0000',
            documentNumber: cleanClientDoc,
            leadType: 'cliente',
            categoryInterest: currentProject.category,
            city: 'Balneário Camboriú / SC',
            projectId: currentProject.id,
            message: truncateText(
              `SOLICITAÇÃO MESA CONTRATANTE — Obra: ${currentProject.title} | Valor: ${formatBRL(
                totalValue
              )} | Prazo: ${executionDays} dias | Cláusulas: ${clauseTitles} | Pagamento: ${cleanPayment}`,
              1500
            ),
            status: 'novo',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `inquiries/${inquiryId}`
          );
        }

        setFeedback({
          type: 'success',
          text: 'Dossiê de Fechamento de Obra enviado à Mesa Contratante do Paulo com todas as cláusulas selecionadas.',
        });
        onContractSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#5A6662] mb-2">
            Mesa Contratante Executiva · {SEGA_CONTACT.foro}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181E1C] text-balance">
            Fechamento de Obra &amp; Cláusulas na Lei
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D4CFC4] bg-white text-[#181E1C] text-xs font-medium rounded-md hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Imprimir Minuta Contratual
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`no-print p-4 rounded-lg border text-sm ${
            feedback.type === 'success'
              ? 'bg-[#EEF3F0] border-[#B8CCC1] text-[#1D352B]'
              : 'bg-[#FDF2F2] border-[#E8C5C5] text-[#7D2424]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Controls */}
        <div className="no-print lg:col-span-5 bg-white border border-[#E2DFD7] rounded-lg p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2 text-[#3E4D48]">
            <Scale className="w-4 h-4" />
            <h2 className="font-display text-2xl font-semibold text-[#181E1C]">
              Parâmetros do Contrato
            </h2>
          </div>

          <div>
            <label
              htmlFor="ctr-project"
              className="block text-xs font-medium text-[#4A5350] mb-1.5"
            >
              Empreendimento / Tipo de Obra
            </label>
            <select
              id="ctr-project"
              value={projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({CATEGORY_LABELS[p.category]})
                </option>
              ))}
            </select>
          </div>

          {isAdmin && clientDirectory.length > 0 && (
            <div>
              <label
                htmlFor="ctr-client-dir"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                Vincular Cliente Cadastrado (Opcional)
              </label>
              <select
                id="ctr-client-dir"
                value={selectedClientUid}
                onChange={(e) => handleSelectClientFromDirectory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
              >
                <option value="">Selecionar cliente da base...</option>
                {clientDirectory.map((row) => (
                  <option key={row.profile.uid} value={row.profile.uid}>
                    {row.profile.displayName} ({row.profile.city}/
                    {row.profile.uf})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ctr-client-name"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                Nome / Razão Social do Contratante
              </label>
              <input
                id="ctr-client-name"
                type="text"
                maxLength={140}
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
              />
            </div>
            <div>
              <label
                htmlFor="ctr-client-doc"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                CPF / CNPJ
              </label>
              <input
                id="ctr-client-doc"
                type="text"
                maxLength={24}
                value={clientDocument}
                onChange={(e) => setClientDocument(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ctr-value"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                Valor Global da Obra (R$)
              </label>
              <input
                id="ctr-value"
                type="number"
                min={1000}
                step={5000}
                value={totalValue}
                onChange={(e) => setTotalValue(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
              />
            </div>
            <div>
              <label
                htmlFor="ctr-days"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                Prazo de Execução (Dias)
              </label>
              <input
                id="ctr-days"
                type="number"
                min={1}
                max={3650}
                value={executionDays}
                onChange={(e) => setExecutionDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ctr-payment"
              className="block text-xs font-medium text-[#4A5350] mb-1.5"
            >
              Cronograma Físico-Financeiro
            </label>
            <textarea
              id="ctr-payment"
              rows={2}
              maxLength={400}
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
            />
          </div>

          {/* Legal Clauses Toggle List */}
          <div className="pt-2 border-t border-[#E2DFD7] space-y-2.5">
            <p className="text-xs font-semibold text-[#181E1C]">
              Cláusulas na Lei Aplicáveis ({selectedClauseIds.length} selecionadas)
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {SEGA_LEGAL_CLAUSES.map((clause) => {
                const checked = selectedClauseIds.includes(clause.id);
                return (
                  <button
                    key={clause.id}
                    type="button"
                    onClick={() => toggleClause(clause.id)}
                    className={`w-full text-left p-2.5 rounded-md border text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[#FAF9F6] border-[#3E4D48] text-[#181E1C]'
                        : 'bg-white border-[#E2DFD7] text-[#5A6662]'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-[#3E4D48] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-[#9AA19E] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {clause.numberLabel} — {clause.title}
                      </p>
                      <p className="text-[11px] text-[#6B7571] mt-0.5">
                        {clause.legalBasis}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="ctr-custom"
              className="block text-xs font-medium text-[#4A5350] mb-1.5"
            >
              Disposições Específicas da Obra (Opcional)
            </label>
            <textarea
              id="ctr-custom"
              rows={2}
              maxLength={6000}
              value={customClausesText}
              onChange={(e) => setCustomClausesText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
            />
          </div>

          {isAdmin && (
            <div>
              <label
                htmlFor="ctr-status"
                className="block text-xs font-medium text-[#4A5350] mb-1.5"
              >
                Status do Fechamento (Diretoria Paulo)
              </label>
              <select
                id="ctr-status"
                value={adminTargetStatus}
                onChange={(e) =>
                  setAdminTargetStatus(e.target.value as ContractStatus)
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#3E4D48]"
              >
                <option value="rascunho">Rascunho Executivo</option>
                <option value="aguardando_cliente">
                  Enviar para Aceite do Cliente
                </option>
                <option value="obra_fechada">
                  Obra Fechada — Em Execução
                </option>
                <option value="encerrado">Contrato Encerrado</option>
              </select>
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveContract()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <FileCheck2 className="w-4 h-4" />
            {saving
              ? 'Registrando Contrato...'
              : !currentUser
                ? 'Entrar com Google para Formalizar Contrato'
                : isAdmin
                  ? 'Registrar e Fechar Obra no Sistema'
                  : 'Enviar Minuta para Mesa Contratante'}
          </button>
        </div>

        {/* Right Live Executive Contract Document */}
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg p-7 sm:p-10 print-contract space-y-6">
          <div className="border-b border-[#E2DFD7] pb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] text-[#8C6D46] tracking-wider uppercase mb-1">
                Minuta Executiva Jurídica · SEGA Empreendimentos
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#181E1C]">
                Instrumento Particular de Empreitada e Fechamento de Obra
              </h3>
            </div>
            <div className="text-right font-mono text-xs text-[#5A6662]">
              <p>Balneário Camboriú / SC</p>
              <p className="tabular-nums">
                {new Date().toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>

          {/* Parties & Financial Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF9F6] border border-[#E2DFD7] rounded-md p-4 text-xs">
            <div>
              <p className="text-[#6B7571] mb-1">CONTRATADA</p>
              <p className="font-semibold text-[#181E1C]">
                {SEGA_CONTACT.company}
              </p>
              <p className="text-[#4A5350]">
                Diretoria: {SEGA_CONTACT.director} · {SEGA_CONTACT.phones}
              </p>
            </div>
            <div>
              <p className="text-[#6B7571] mb-1">CONTRATANTE</p>
              <p className="font-semibold text-[#181E1C]">{clientName}</p>
              <p className="font-mono text-[#4A5350]">CPF/CNPJ: {clientDocument}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 py-3 border-y border-[#E2DFD7] text-xs">
            <div>
              <span className="text-[#6B7571] block">Objeto</span>
              <span className="font-semibold text-[#181E1C]">
                {currentProject?.title}
              </span>
            </div>
            <div>
              <span className="text-[#6B7571] block">Valor Global</span>
              <span className="font-mono font-semibold text-[#181E1C] tabular-nums">
                {formatBRL(totalValue)}
              </span>
            </div>
            <div>
              <span className="text-[#6B7571] block">Prazo Contratado</span>
              <span className="font-mono font-semibold text-[#181E1C] tabular-nums">
                {executionDays} dias corridos
              </span>
            </div>
          </div>

          <div className="text-xs text-[#4A5350] leading-relaxed">
            <span className="font-semibold text-[#181E1C]">
              Condições de Pagamento:{' '}
            </span>
            {paymentTerms}
          </div>

          {/* Clauses */}
          <div className="space-y-4">
            {activeClauses.map((clause, index) => (
              <div key={clause.id} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#181E1C]">
                    {index + 1}. {clause.title}
                  </h4>
                  <span className="font-mono text-[11px] text-[#8C6D46]">
                    {clause.legalBasis}
                  </span>
                </div>
                <p className="text-xs text-[#4A5350] leading-relaxed">
                  {clause.body}
                </p>
              </div>
            ))}

            {customClausesText.trim().length > 0 && (
              <div className="pt-3 border-t border-[#E2DFD7]">
                <h4 className="text-sm font-semibold text-[#181E1C] mb-1">
                  Disposições Adicionais Acordadas
                </h4>
                <p className="text-xs text-[#4A5350] leading-relaxed whitespace-pre-line">
                  {customClausesText}
                </p>
              </div>
            )}
          </div>

          {/* Signature Lines */}
          <div className="pt-8 mt-6 border-t border-[#E2DFD7] grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs text-center">
            <div className="pt-6 border-t border-[#181E1C]/40">
              <p className="font-semibold text-[#181E1C]">
                {SEGA_CONTACT.director}
              </p>
              <p className="text-[#5A6662]">{SEGA_CONTACT.company}</p>
            </div>
            <div className="pt-6 border-t border-[#181E1C]/40">
              <p className="font-semibold text-[#181E1C]">{clientName}</p>
              <p className="font-mono text-[#5A6662]">CPF/CNPJ: {clientDocument}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
