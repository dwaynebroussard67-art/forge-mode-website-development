import { Component, useEffect, type ReactNode } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer";
import Nav from "./components/Nav";
import About from "./pages/About";
import Admin from "./pages/Admin";
import Builder from "./pages/Builder";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Playbook from "./pages/Playbook";
import Pricing from "./pages/Pricing";
import Templates from "./pages/Templates";
import Sentinel from "./pages/Sentinel";

class RouteError extends Component<{ children: ReactNode }, { err: Error | null }> {
  state: { err: Error | null } = { err: null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  render() {
    if (this.state.err) {
      return (
        <div className="mx-auto max-w-lg px-5 py-32 text-center">
          <p className="mlabel ember">Something snagged</p>
          <h1 className="font-display mt-3 text-2xl font-extrabold">That page hit a snag.</h1>
          <p className="mt-2 text-sm text-muted">{this.state.err.message}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" className="btn-ember" onClick={() => this.setState({ err: null })}>
              Try again
            </button>
            <Link to="/" className="btn-ghost" onClick={() => this.setState({ err: null })}>
              Back home
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return null;
}

function RouteErrorGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <RouteError key={pathname}>{children}</RouteError>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollTop />
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <Nav />
        <main className="flex-1">
          <RouteErrorGate>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/builder" element={<Builder />} />
            <Route path="/sentinel" element={<Sentinel />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/playbook" element={<Playbook />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Home />} />
          </Routes>
          </RouteErrorGate>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
