import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado na plataforma.',
    };
  }

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          displayDetail = `${parsed.error} (${parsed.operationType} em ${parsed.path ?? 'recurso'})`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2DFD7] p-8 rounded-lg">
            <div className="flex items-center gap-3 text-[#8C6D46] mb-4">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display text-2xl font-semibold text-[#181E1C]">
                Acesso ou Operação Interrompida
              </h2>
            </div>
            <p className="text-sm text-[#4A5350] leading-relaxed mb-6 break-words">
              {displayDetail}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3E4D48] text-white text-sm font-medium rounded-md hover:bg-[#2E3A36] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Restaurar Visualização
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
