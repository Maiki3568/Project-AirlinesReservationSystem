/**
 * Top-level React error boundary preventing full white-screen crashes on unexpected render errors.
 */
import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected interface error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-4">
          <div className="jetly-card rounded-3xl max-w-lg w-full p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#123524]">Something went wrong</h1>
            <p className="text-sm text-[#5c625a]">{this.state.message}</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.assign('/');
                }}
                className="px-6 py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                Back to Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-6 py-2.5 rounded-full border border-[#ded5c1] text-xs font-bold uppercase tracking-wider text-[#123524] inline-flex items-center gap-2 hover:bg-[#f4efe4]"
              >
                <RotateCcw className="w-4 h-4" />
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
