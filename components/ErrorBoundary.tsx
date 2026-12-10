import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Неизвестная ошибка приложения',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Arcade ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#12100e] text-[#f4efe6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#1c1814] border border-[#3a3026] rounded-xl p-6 space-y-4">
            <h1 className="font-arcade text-base text-amber-400">
              Сбой игрового автомата
            </h1>
            <p className="text-sm text-[#cfc5b7] leading-relaxed">
              Произошла ошибка при подключении или обновлении игрового состояния. Попробуйте перезапустить сессию.
            </p>
            <div className="text-xs font-mono-tabular bg-[#120f0c] border border-[#2f261e] rounded-lg p-3 text-amber-200/80 break-words">
              {this.state.errorMessage.slice(0, 260)}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#14100b] font-semibold text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Перезагрузить игру
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
