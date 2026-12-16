import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('LANTERA ErrorBoundary:', error, info);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F9F7] dark:bg-[#0E1512] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#BA1A1A] dark:text-[#FFB4AB]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-semibold">Kendala Layanan LANTERA</h2>
            </div>
            <p className="text-sm text-[#3F4944] dark:text-[#BFC9C2] leading-relaxed">
              Aplikasi mengalami gangguan saat memproses permintaan. Silakan muat ulang halaman
              untuk melanjutkan.
            </p>
            <div className="bg-[#F0F5F2] dark:bg-[#09100D] border border-[#DCE5DF] dark:border-[#2F3733] rounded-lg p-3 text-xs font-mono-tabular text-[#3F4944] dark:text-[#BFC9C2] break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
