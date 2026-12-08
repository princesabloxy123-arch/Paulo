/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { BiographySection } from './components/BiographySection';
import { ContractingDesk } from './components/ContractingDesk';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FlagsAndMiniaturesBar } from './components/FlagsAndMiniaturesBar';
import { FloatingLeftBar } from './components/FloatingLeftBar';
import { FloatingWhatsAppRight } from './components/FloatingWhatsAppRight';
import { PauloAdminPanel } from './components/PauloAdminPanel';
import { PortalAuthAndIntake } from './components/PortalAuthAndIntake';
import { PortfolioShowcase } from './components/PortfolioShowcase';
import { ActiveWorkspace, TopBar } from './components/TopBar';
import { SEGA_BASE_PROJECTS, SEGA_CONTACT } from './data/segaCatalog';
import { fetchServerProjects } from './lib/adminApi';
import { ProjectItem, RegistrationRecord } from './types/sega';

function SegaPlatform() {
  const [activeWorkspace, setActiveWorkspace] =
    useState<ActiveWorkspace>('showcase');
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [projects, setProjects] = useState<ProjectItem[]>(SEGA_BASE_PROJECTS);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );
  const [selectedLead, setSelectedLead] = useState<RegistrationRecord | null>(
    null
  );
  const [portalInitialTab, setPortalInitialTab] = useState<
    'client' | 'investor' | 'admin'
  >('client');
  const [clientDirectory, setClientDirectory] = useState<RegistrationRecord[]>(
    []
  );
  const [floatingBarOpen, setFloatingBarOpen] = useState(false);

  const refreshProjects = useCallback(async () => {
    try {
      const liveProjects = await fetchServerProjects();
      const liveMap = new Map(liveProjects.map((p) => [p.id, p]));
      const merged: ProjectItem[] = [
        ...liveProjects,
        ...SEGA_BASE_PROJECTS.filter((base) => !liveMap.has(base.id)),
      ];
      setProjects(merged);
    } catch {
      // Keep bundled SEGA_BASE_PROJECTS visible if backend read fails transiently
    }
  }, []);

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  function handleNavigate(target: ActiveWorkspace) {
    setActiveWorkspace(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectForContract(
    project?: ProjectItem,
    lead?: RegistrationRecord
  ) {
    if (project) setSelectedProject(project);
    if (lead) setSelectedLead(lead);
    handleNavigate('contracting');
  }

  function handleSelectForPortal(
    mode: 'client' | 'investor',
    project?: ProjectItem
  ) {
    setPortalInitialTab(mode);
    if (project) setSelectedProject(project);
    handleNavigate('portal');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EEE7] text-[#181E1C]">
      <TopBar
        activeWorkspace={activeWorkspace}
        onNavigate={handleNavigate}
        isAdminAuthenticated={Boolean(adminToken)}
      />

      <FlagsAndMiniaturesBar
        onSelectMediaPreview={() => handleNavigate('showcase')}
      />

      <FloatingLeftBar
        isOpen={floatingBarOpen}
        onToggleOpen={setFloatingBarOpen}
        onNavigate={(target, portalTab) => {
          if (portalTab) setPortalInitialTab(portalTab);
          handleNavigate(target);
        }}
      />

      <main
        className={`flex-1 transition-[padding] duration-200 ${
          floatingBarOpen ? 'lg:pl-[316px]' : 'lg:pl-[184px]'
        }`}
      >
        {activeWorkspace === 'showcase' && (
          <>
            <PortfolioShowcase
              projects={projects}
              onSelectForContract={handleSelectForContract}
              onSelectForPortal={handleSelectForPortal}
              onGoToHistory={() => handleNavigate('history')}
            />
            <div className="border-t border-[#DCD7CC] bg-[#E7E3DA]/60">
              <BiographySection
                onGoToPortal={() => handleSelectForPortal('client')}
                onGoToContracting={() => handleNavigate('contracting')}
              />
            </div>
          </>
        )}

        {activeWorkspace === 'history' && (
          <BiographySection
            onGoToPortal={() => handleSelectForPortal('client')}
            onGoToContracting={() => handleNavigate('contracting')}
          />
        )}

        {activeWorkspace === 'portal' && (
          <PortalAuthAndIntake
            adminToken={adminToken}
            onAdminTokenChange={setAdminToken}
            initialTab={portalInitialTab}
            preselectedProject={selectedProject}
            projects={projects}
            onGoToAdmin={() => handleNavigate('admin')}
            onOpenContractDesk={handleSelectForContract}
          />
        )}

        {activeWorkspace === 'contracting' && (
          <ContractingDesk
            adminToken={adminToken}
            projects={projects}
            selectedProject={selectedProject}
            selectedLead={selectedLead}
            clientDirectory={clientDirectory}
            onContractSaved={() => {
              // Keep user on ContractingDesk to inspect or print
            }}
          />
        )}

        {activeWorkspace === 'admin' && (
          <PauloAdminPanel
            adminToken={adminToken}
            onAdminTokenChange={setAdminToken}
            projects={projects}
            onRefreshProjects={refreshProjects}
            onOpenContractDesk={handleSelectForContract}
            onDirectoryLoaded={setClientDirectory}
          />
        )}
      </main>

      <footer
        className={`no-print border-t border-[#E2DFD7] bg-white mt-16 transition-[padding] duration-200 ${
          floatingBarOpen ? 'lg:pl-[316px]' : 'lg:pl-[184px]'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5A6662]">
          <div>
            <p className="font-display text-lg font-semibold text-[#181E1C]">
              {SEGA_CONTACT.company}
            </p>
            <p className="mt-0.5">{SEGA_CONTACT.region}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono tabular-nums">
              Contato {SEGA_CONTACT.director}: {SEGA_CONTACT.phones}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleNavigate('contracting')}
              className="hover:text-[#181E1C] cursor-pointer"
            >
              Mesa Contratante
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setPortalInitialTab('admin');
                handleNavigate('admin');
              }}
              className="hover:text-[#181E1C] cursor-pointer"
            >
              Painel Paulo
            </button>
          </div>
        </div>
      </footer>

      <FloatingWhatsAppRight />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SegaPlatform />
    </ErrorBoundary>
  );
}
