import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "https://fraudgraphai-m72y.onrender.com").replace(/\/+$/, "");
const CASES = Array.from({ length: 20 }, (_, i) => `HHG-${String(i + 1).padStart(3, "0")}`);

function percent(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `${(number * 100).toFixed(1)}%` : "—";
}
function money(value) {
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(number) : "Not available";
}
function label(value) {
  return String(value || "Not specified").replaceAll("_", " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
function ActionList({ title, actions }) {
  return <section className="panel action-panel">
    <div className="section-head"><div><span className="eyebrow">RECOMMENDATIONS</span><h3>{title}</h3></div><span className="count">{actions?.length || 0}</span></div>
    {actions?.length ? <div className="action-list">{actions.map((item, i) => <article className="action-item" key={`${item.action}-${i}`}>
      <div className="action-top"><strong>{label(item.action)}</strong><span className={`approval ${item.approval === "auto" ? "approval-auto" : "approval-review"}`}>{item.approval === "auto" ? "AUTO ROUTE" : `REVIEW · ${item.approval || "L2"}`}</span></div>
      <p>{item.reason || "No rationale supplied in the benchmark artifact."}</p>
      {item.supported === false && <small className="warning-text">Unsupported action — manual review required.</small>}
    </article>)}</div> : <p className="muted">No recommendations recorded.</p>}
  </section>;
}
function App() {
  const [caseId, setCaseId] = useState("HHG-001");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [service, setService] = useState("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/health`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject(new Error("Backend unavailable")))
      .then(data => setService(data.case_store_ready ? "online" : "degraded"))
      .catch(() => setService("offline"));
    return () => controller.abort();
  }, []);

  async function investigate(event) {
    event?.preventDefault();
    const id = caseId.trim().toUpperCase();
    if (!/^HHG-\d{3}$/.test(id) || !CASES.includes(id)) {
      setResult({ error: "Valid case ID HHG-001 se HHG-020 tak hona chahiye." });
      return;
    }
    setCaseId(id);
    setLoading(true);
    setResult(null);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(`${API}/investigate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_id: id, trigger: "analyst" }),
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Request failed (HTTP ${response.status}).`);
      setResult(data);
      setService("online");
    } catch (error) {
      setResult({ error: error?.name === "AbortError" ? "Backend response timeout. Please retry." : error instanceof Error ? error.message : "Could not reach the backend." });
      setService("offline");
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  const probability = Number(result?.fraud_probability);
  const pct = Number.isFinite(probability) ? Math.max(0, Math.min(100, probability * 100)) : 0;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">FG</div><div><b>FraudGraph</b><span>INTELLIGENCE DESK</span></div></div>
      <div className="side-label">WORKSPACE</div>
      <div className="nav-link active"><span className="nav-icon">◈</span> Investigation</div>
      <div className="side-label side-label-lower">DATASET</div>
      <div className="dataset-card"><span className="dataset-dot"></span><div><b>HHGOA benchmark</b><small>20 case studies</small></div></div>
      <div className="sidebar-bottom"><span className={`status-dot status-${service}`}></span><div><b>{service === "online" ? "API connected" : service === "checking" ? "Checking API…" : "API unavailable"}</b><small>{API.replace(/^https?:\/\//, "")}</small></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="crumb">WORKSPACE / <b>INVESTIGATION</b></span><p>Analyst workspace</p></div><div className="top-right"><span className="demo-pill">BENCHMARK MODE</span><div className="avatar">A</div></div></header>
      <div className="content">
        <section className="page-heading"><div><span className="eyebrow">FRAUD OPERATIONS</span><h1>Investigation desk</h1><p>Review case evidence, risk signals and recommended next steps.</p></div><div className="heading-meta"><span className={`status-dot status-${service}`}></span>{service === "online" ? "Service available" : service === "checking" ? "Connecting…" : "Service unavailable"}</div></section>
        <section className="search-panel panel">
          <div className="search-copy"><div className="search-symbol">⌕</div><div><h2>Open a benchmark case</h2><p>Select a case ID to load its recorded investigation.</p></div></div>
          <form onSubmit={investigate} className="case-form">
            <label htmlFor="case-id">CASE REFERENCE</label>
            <div className="input-row"><select id="case-id" value={caseId} onChange={e => setCaseId(e.target.value)}>{CASES.map(id => <option key={id}>{id}</option>)}</select><button type="submit" disabled={loading}>{loading ? <><span className="spinner"></span> Loading</> : "Run review →"}</button></div>
          </form>
        </section>
        {!result && <section className="empty-state panel"><div className="empty-art"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="empty-core">⌕</div></div><h2>Ready when you are</h2><p>Choose one of the 20 benchmark cases above to inspect the recorded evidence and recommendations.</p><div className="case-chips">{["HHG-001","HHG-003","HHG-011","HHG-020"].map(id => <button className="chip" type="button" key={id} onClick={() => { setCaseId(id); }}>{id}</button>)}</div></section>}
        {loading && <div className="loading-line" role="status">Loading benchmark evidence…</div>}
        {result?.error && <div className="error-box" role="alert"><b>Unable to load case</b><p>{result.error}</p></div>}
        {result && !result.error && <div className="results">
          <div className="mode-notice"><span>ⓘ</span><div><b>Recorded benchmark result</b><p>This view replays a prepared case artifact. It does not perform a live graph query, LLM investigation or financial action.</p></div></div>
          <div className="overview-grid">
            <article className="metric-card"><span>CASE REFERENCE</span><strong>{result.case_id}</strong><small>HHGOA benchmark</small></article>
            <article className="metric-card"><span>CASE STATUS</span><strong className="metric-cap">{label(result.case_status)}</strong><small>Recorded status</small></article>
            <article className="metric-card"><span>RECORDED VERDICT</span><strong className="metric-cap">{label(result.verdict)}</strong><small>Benchmark assessment</small></article>
            <article className="metric-card risk-card"><span>FRAUD PROBABILITY</span><strong>{percent(result.fraud_probability)}</strong><div className="risk-track"><i style={{width:`${pct}%`}} /></div><small>Recorded score · not recalculated</small></article>
          </div>
          <div className="two-column">
            <section className="panel summary-panel"><span className="eyebrow">CASE OVERVIEW</span><h2>Investigation summary</h2><p>{result.summary || "No summary supplied."}</p>{(result.pattern || result.pattern_description) && <div className="pattern-box"><span>PATTERN IDENTIFIED</span><b>{label(result.pattern)}</b><p>{result.pattern_description}</p></div>}</section>
            <section className="panel memory-panel"><span className="eyebrow">GRAPH MEMORY</span><h3>TigerGraph connection</h3><div className="memory-status"><span className={`status-dot ${result.tigergraph?.connected ? "status-online" : "status-offline"}`}></span><b>{result.tigergraph?.connected ? "Connection verified" : "Not connected / not verified"}</b></div><p>Credentials configured: <b>{result.tigergraph?.configured ? "Yes" : "No"}</b></p><p>Case written to graph: <b>{result.case_memory?.written_to_graph ? "Recorded" : "No"}</b></p><small>Configuration alone does not prove graph connectivity.</small></section>
          </div>
          <section className="panel evidence-panel"><div className="section-head"><div><span className="eyebrow">SUPPORTING SIGNALS</span><h2>Evidence review</h2></div><span className="count">{result.evidence?.length || 0} ITEMS</span></div><div className="evidence-grid">{(result.evidence || []).map((item,i) => <article className="evidence-item" key={item.ref || i}><div className="evidence-index">{String(i+1).padStart(2,"0")}</div><div><b>{item.source || "Evidence source"}</b><p>{item.claim || "No claim supplied."}</p>{item.ref && <small>REF · {item.ref}</small>}</div></article>)}</div>
          {(result.evidence_requests || []).length > 0 && <div className="requests"><h3>Outstanding evidence requests</h3>{result.evidence_requests.map((item,i)=><div className="request-row" key={i}><span>↗</span><div><b>{label(item.type || "Evidence request")}</b><p>{item.reason || item.assumed_response || "Awaiting additional information."}</p></div></div>)}</div>}</section>
          <div className="action-columns"><ActionList title="Initial recommendations" actions={result.next_best_action?.initial}/><ActionList title="Final recommendations" actions={result.next_best_action?.final}/></div>
          {result.next_best_action?.what_changed && <section className="panel change-panel"><span className="eyebrow">DECISION TRACE</span><h3>What changed</h3><p>{result.next_best_action.what_changed}</p></section>}
          <section className="panel sar-panel"><div><span className="eyebrow">COMPLIANCE REVIEW</span><h3>Suspicious activity report</h3><p>{result.sar?.reason || "No SAR rationale supplied."}</p>{result.sar?.narrative && <p>{result.sar.narrative}</p>}</div><div className="sar-meta"><span className={result.sar?.file ? "sar-flag" : "neutral-flag"}>{result.sar?.file ? "FLAGGED IN ARTIFACT" : "NOT FLAGGED"}</span><b>{money(result.sar?.total_amount_usd)}</b><small>Recorded amount · USD</small></div></section>
          {result.stop_reason && <section className="panel stop-panel"><span className="eyebrow">WORKFLOW</span><h3>Recorded stop reason</h3><p>{result.stop_reason}</p></section>}
          <details className="json-details"><summary>Inspect raw response</summary><pre>{JSON.stringify(result,null,2)}</pre></details>
        </div>}
        <footer>FraudGraph AI <span>·</span> Analyst interface <span>·</span> Benchmark prototype only</footer>
      </div>
    </main>
  </div>;
}
createRoot(document.getElementById("root")).render(<App />);
