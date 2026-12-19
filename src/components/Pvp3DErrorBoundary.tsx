import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, ArrowLeft } from 'lucide-react';

interface Pvp3DErrorBoundaryProps {
  stage: string;
  children: ReactNode;
  onRetry?: () => void;
  onExit?: () => void;
}

interface Pvp3DErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  errorStage: string;
}

export class Pvp3DErrorBoundary extends Component<
  Pvp3DErrorBoundaryProps,
  Pvp3DErrorBoundaryState
> {
  public state: Pvp3DErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    errorStage: this.props.stage,
  };

  public static getDerivedStateFromError(error: Error): Partial<Pvp3DErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al renderizar la arena 3D.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    const compLine = info.componentStack
      ? info.componentStack.split('\n').map((l) => l.trim()).find(Boolean)
      : '';
    this.setState({
      errorMessage: error?.message || 'Error inesperado al renderizar la arena 3D.',
      errorStage: compLine ? `${this.props.stage} (${compLine})` : this.props.stage,
    });
  }

  private handleRetry = (): void => {
    this.setState({
      hasError: false,
      errorMessage: '',
      errorStage: this.props.stage,
    });
    this.props.onRetry?.();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="fixed inset-0 z-[70] bg-[#04060B] text-[#F8FAFC] flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E62129]/65 bg-[#0A0D14] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.82)] space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E62129]/20 border border-[#E62129]/55 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#FF4D54]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-white">
                No se pudo cargar la arena 3D
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5 break-words">
                Etapa: <strong className="text-[#FDE68A]">{this.state.errorStage}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#05070C] border border-[#1E2534] p-3 text-xs font-mono text-rose-200 break-words">
            {this.state.errorMessage}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="af-crimson-btn flex-1 min-h-[44px] px-4 rounded-xl text-xs font-black text-white inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
            {this.props.onExit && (
              <button
                type="button"
                onClick={this.props.onExit}
                className="af-energy-btn flex-1 min-h-[44px] px-4 rounded-xl text-xs font-black text-slate-200 inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a PvP</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
