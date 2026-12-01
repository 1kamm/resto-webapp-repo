import { Component, type ErrorInfo, type ReactNode } from "react";

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info); }
  render() {
    if (this.state.hasError) return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6"><h1 className="font-bold text-red-800">Halaman tidak dapat dimuat</h1><p className="mt-1 text-sm text-red-700">Silakan muat ulang halaman.</p></div>;
    return this.props.children;
  }
}
