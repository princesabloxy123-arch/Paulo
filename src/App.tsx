/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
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
import {
  auth,
  db,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
} from './lib/firebase';
import { ClientDirectoryRow, ProjectItem } from './types/sega';

function SegaPlatform() {
  const [activeWorkspace, setActiveWorkspace] =
    useState<ActiveWorkspace>('showcase');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [projects, setProjects] = useState<ProjectItem[]>(SEGA_BASE_PROJECTS);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );
  const [portalInitialTab, setPortalInitialTab] = useState<
    'client' | 'investor' | 'admin'
  >('client');
  const [clientDirectory, setClientDirectory] = useState<ClientDirectoryRow[]>(
    []
  );
  const [floatingBarOpen, setFloatingBarOpen] = useState(false);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (isAdminEmail(user)) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const refreshProjects = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, 'projects'), limit(50)));
      const liveProjects = snap.docs.map((d) => ({
        ...(d.data() as ProjectItem),
        isCatalogFallback: false,
      }));
      const liveMap = new Map(liveProjects.map((p) => [p.id, p]));
      const merged: ProjectItem[] = [
        ...liveProjects,
        ...SEGA_BASE_PROJECTS.filter((base) => !liveMap.has(base.id)),
      ];
      setProjects(merged);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'projects');
      } catch {
        // Keep bundled SEGA_BASE_PROJECTS visible if Firestore read is unavailable
      }
    }
  }, []);

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  function handleNavigate(target: ActiveWorkspace) {
    setActiveWorkspace(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectForContract(project?: ProjectItem) {
    if (project) setSelectedProject(project);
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
        currentUser={currentUser}
        isAdmin={isAdmin}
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
            currentUser={currentUser}
            authReady={authReady}
            isAdmin={isAdmin}
            initialTab={portalInitialTab}
            preselectedProject={selectedProject}
            projects={projects}
            onGoToAdmin={() => handleNavigate('admin')}
            onOpenContractDesk={handleSelectForContract}
          />
        )}

        {activeWorkspace === 'contracting' && (
          <ContractingDesk
            currentUser={currentUser}
            isAdmin={isAdmin}
            projects={projects}
            selectedProject={selectedProject}
            clientDirectory={clientDirectory}
            onContractSaved={() => {
              // Keep user on ContractingDesk to inspect or print
            }}
          />
        )}

        {activeWorkspace === 'admin' && (
          <PauloAdminPanel
            currentUser={currentUser}
            authReady={authReady}
            isAdmin={isAdmin}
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
