import { Component } from "react";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("CareerCompass UI boundary", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="grid min-h-screen place-items-center bg-canvas px-5 text-center">
          <div><h1 className="text-3xl font-black text-ink">This page could not be displayed.</h1><p className="mt-3 text-muted">Your data was not changed. Reload the page to try again.</p><button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-xl bg-ink px-5 py-3 font-bold text-white">Reload</button></div>
        </main>
      );
    }
    return this.props.children;
  }
}
