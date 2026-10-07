import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer";
import Nav from "./components/Nav";
import About from "./pages/About";
import Admin from "./pages/Admin";
import Builder from "./pages/Builder";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Headliners from "./pages/Headliners";
import Playbook from "./pages/Playbook";

const KeepTheLightsOn = lazy(() => import("./pages/KeepTheLightsOn"));
const Sponsors = lazy(() => import("./pages/Sponsors"));
const Outreach = lazy(() => import("./pages/Outreach"));
const Gallery = lazy(() => import("./pages/Gallery"));
import Portal from "./pages/Portal";
import Pricing from "./pages/Pricing";
import Pay from "./pages/Pay";
import Templates from "./pages/Templates";
import Sentinel from "./pages/Sentinel";
import SalesIntake from "./pages/SalesIntake";
import Start from "./pages/Start";
import Training from "./pages/Training";
import Queue from "./pages/Queue";
import AddTarget from "./pages/AddTarget";
import BuildRequest from "./pages/BuildRequest";
import Commissions from "./pages/Commissions";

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

/* Unknown URLs say so — silently rendering the home page makes a broken link
 * look like a dead button instead of a missing page. */
function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-xl px-5 py-40 text-center">
      <p className="mlabel ember">404 — nothing forged here</p>
      <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight">
        That address isn’t part of the site.
      </h1>
      <p className="mt-3 text-sm text-muted">
        We looked for <code className="font-mono text-ink">{pathname}</code> and it isn’t in the shop.
        Here’s the way back in:
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-ember">
          Home
        </Link>
        <Link to="/start" className="btn-ghost">
          Guided start
        </Link>
        <Link to="/templates" className="btn-ghost">
          Templates
        </Link>
        <Link to="/builder" className="btn-ghost">
          Build a site
        </Link>
        <Link to="/sentinel" className="btn-ghost">
          Sentinel
        </Link>
      </div>
    </div>
  );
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
        <main id="main" className="flex-1" role="main">
          <RouteErrorGate>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/start" element={<Start />} />
            <Route path="/headliners" element={<Headliners />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/builder" element={<Builder />} />
            <Route path="/sentinel" element={<Sentinel />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/pay" element={<Pay />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/account" element={<Portal />} />
            <Route path="/order" element={<Portal />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route
              path="/keep-the-lights-on"
              element={
                <Suspense fallback={<p className="mx-auto max-w-lg px-5 py-32 text-center text-sm text-muted" role="status">Loading campaign preview…</p>}>
                  <KeepTheLightsOn />
                </Suspense>
              }
            />
            <Route
              path="/sponsors"
              element={
                <Suspense fallback={<p className="mx-auto max-w-lg px-5 py-32 text-center text-sm text-muted" role="status">Loading the letter…</p>}>
                  <Sponsors />
                </Suspense>
              }
            />
            <Route
              path="/gallery"
              element={
                <Suspense fallback={<p className="mx-auto max-w-lg px-5 py-32 text-center text-sm text-muted" role="status">Loading the picture library…</p>}>
                  <Gallery />
                </Suspense>
              }
            />
            <Route
              path="/outreach"
              element={
                <Suspense fallback={<p className="mx-auto max-w-lg px-5 py-32 text-center text-sm text-muted" role="status">Loading outreach…</p>}>
                  <Outreach />
                </Suspense>
              }
            />
            <Route path="/playbook" element={<Playbook />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/intake" element={<SalesIntake />} />
            <Route path="/sales" element={<SalesIntake />} />
            <Route path="/training" element={<Training />} />
            <Route path="/queue" element={<Queue />} />
            <Route path="/queue/add-target" element={<AddTarget />} />
            <Route path="/build-request" element={<BuildRequest />} />
            <Route path="/commissions" element={<Commissions />} />
            <Route path="/join" element={<SalesIntake />} />
            <Route path="/onboard" element={<SalesIntake />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </RouteErrorGate>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
