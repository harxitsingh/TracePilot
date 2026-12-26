import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Top-level React ErrorBoundary preventing uncaught render failures
 * from crashing the application to a blank screen.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error) {
    // Keep failure observable in development without exposing sensitive runtime internals
    if (import.meta.env.DEV) {
      console.error('[TracePilot ErrorBoundary]', error);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-bg p-6 text-text">
          <div className="card-surface w-full max-w-md p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-danger/30 bg-danger/10 text-danger-text">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-text">Something went wrong</h1>
            <p className="mt-2 text-sm text-text-muted">
              TracePilot encountered an unexpected UI error while rendering this view.
            </p>
            {this.state.errorMessage && (
              <p className="mono-text mt-3 rounded-lg border border-border bg-surface-inset px-3 py-2 text-xs text-danger-text">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" onClick={this.handleReload} className="btn-primary">
                <RotateCcw className="h-4 w-4" />
                Reload Page
              </button>
              <a href="/" className="btn-secondary">
                Back to Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
