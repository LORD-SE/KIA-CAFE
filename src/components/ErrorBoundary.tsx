import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Lightweight graceful fallback so unexpected runtime or network hiccups
 * never leave visitors on a blank page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Kept quiet in production UI; recovery action reloads cleanly
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex h-[100dvh] w-full flex-col items-center justify-center bg-warm-ivory px-6 text-center text-espresso-brown">
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
            Let’s refresh the page
          </h1>
          <p className="mt-3 max-w-md font-body text-sm leading-relaxed text-roasted-cocoa sm:text-base">
            Something interrupted loading on this connection. Tap below to bring KIA Café right
            back.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 cursor-pointer rounded-full bg-espresso-brown px-7 py-3 font-body text-xs font-semibold uppercase tracking-[0.09em] text-cream-white transition-colors hover:bg-roasted-cocoa"
          >
            Reload
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
