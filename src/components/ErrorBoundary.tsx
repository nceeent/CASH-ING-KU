import { Component, ErrorInfo, ReactNode } from 'react';
import { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  parsedInfo: FirestoreErrorInfo | null;
  rawMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    parsedInfo: null,
    rawMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let parsedInfo: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message) as FirestoreErrorInfo;
      if (candidate && typeof candidate.error === 'string' && 'operationType' in candidate) {
        parsedInfo = candidate;
      }
    } catch {
      parsedInfo = null;
    }

    return {
      hasError: true,
      parsedInfo,
      rawMessage: error.message,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught ErrorBoundary error:', error, info);
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      parsedInfo: null,
      rawMessage: '',
    });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isPermissionError =
      this.state.parsedInfo?.error.toLowerCase().includes('permission') ||
      this.state.rawMessage.toLowerCase().includes('permission');

    return (
      <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-page-margin">
        <div className="w-full max-w-lg rounded-xl bg-light-surface-card border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-start gap-gutter-md">
            <span className="material-symbols-outlined text-[28px] text-light-primary shrink-0" aria-hidden="true">
              gpp_maybe
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {isPermissionError ? 'Akses Ditolak Aturan Keamanan' : 'Terjadi Kesalahan Aplikasi'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-muted">
                {isPermissionError
                  ? 'Operasi database ditolak oleh Firestore Security Rules. Hanya pemilik ulasan yang bisa menghapus ulasannya sendiri, dan hanya UID Admin tunggal yang bisa mengelola katalog atau menghapus ulasan siapa pun.'
                  : 'Terjadi kendala saat memproses permintaan kamu.'}
              </p>
            </div>
          </div>

          {this.state.parsedInfo && (
            <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <p className="font-label text-label-sm text-light-on-surface">
                Detail Operasi: {this.state.parsedInfo.operationType} · {this.state.parsedInfo.path ?? '-'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted break-words">
                {this.state.parsedInfo.error}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted break-all">
                UID Akun: {this.state.parsedInfo.authInfo.userId ?? 'Belum login'}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={this.handleReset}
            className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-md font-label text-label-lg transition-colors duration-state-change hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Kembali ke Katalog</span>
          </button>
        </div>
      </div>
    );
  }
}
