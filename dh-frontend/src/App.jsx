import { useState } from "react";

// ── Config ────────────────────────────────────────────────────────────────────
const API = "http://localhost:8000";

// ── Helpers ───────────────────────────────────────────────────────────────────
function trunc(s, n = 18) {
  if (!s) return "—";
  if (s.length <= n * 2) return s;
  return `${s.slice(0, n)}…${s.slice(-8)}`;
}

async function apiFetch(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

// ── Sub-components ────────────────────────────────────────────────────────────

function KeyRow({ label, value, secret = false }) {
  const [show, setShow] = useState(false);
  const display = secret && !show ? "••••••••••••••••••••" : trunc(value);
  return (
    <div className="mb-3">
      <p className="text-xs font-mono text-slate-400 mb-0.5 uppercase tracking-wider">
        {label}
      </p>
      <div className="flex items-center gap-2">
        <span
          className={`font-mono text-xs break-all leading-relaxed ${
            secret ? "text-amber-300" : "text-emerald-300"
          }`}
        >
          {value ? display : <span className="text-slate-600 italic">not yet generated</span>}
        </span>
        {secret && value && (
          <button
            onClick={() => setShow((v) => !v)}
            className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 hover:bg-slate-600 transition"
          >
            {show ? "hide" : "show"}
          </button>
        )}
      </div>
    </div>
  );
}

function Panel({ title, icon, color, keys = [], highlight, tag }) {
  const borderColor = {
    blue: "border-blue-500/40",
    green: "border-emerald-500/40",
    red: "border-red-500/40",
    slate: "border-slate-600/60",
  }[color] || "border-slate-600";

  const tagColor = {
    blue: "bg-blue-500/20 text-blue-300 border border-blue-500/30",
    green: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30",
    red: "bg-red-500/20 text-red-300 border border-red-500/30",
    slate: "bg-slate-700/50 text-slate-300 border border-slate-500/30",
  }[color];

  return (
    <div
      className={`relative rounded-2xl border ${borderColor} bg-slate-800/60 backdrop-blur-sm p-5 flex flex-col gap-2 shadow-xl`}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className="text-xl">{icon}</span>
          <h2 className="text-base font-semibold text-white tracking-tight">{title}</h2>
        </div>
        {tag && (
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${tagColor}`}>
            {tag}
          </span>
        )}
      </div>
      <div className="h-px bg-slate-700/60 -mx-1 mb-2" />
      {keys.map((k) => (
        <KeyRow key={k.label} {...k} />
      ))}
      {highlight && (
        <div
          className={`mt-2 rounded-xl px-4 py-3 border ${
            highlight.ok
              ? "bg-emerald-900/30 border-emerald-500/40 text-emerald-300"
              : "bg-red-900/30 border-red-500/40 text-red-300"
          }`}
        >
          <p className="text-xs font-mono leading-relaxed">{highlight.text}</p>
        </div>
      )}
    </div>
  );
}

function FlowArrow({ label, value, direction = "down", dimmed = false }) {
  return (
    <div
      className={`flex flex-col items-center gap-1 transition-opacity duration-500 ${
        dimmed ? "opacity-30" : "opacity-100"
      }`}
    >
      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
        {label}
      </span>
      <span className="text-[11px] font-mono text-sky-300 break-all text-center leading-relaxed max-w-[160px]">
        {value ? trunc(value, 10) : "—"}
      </span>
      <span className="text-slate-500 text-xs animate-bounce">{direction === "right" ? "→" : "←"}</span>
    </div>
  );
}

function StepButton({ step, label, onClick, loading, done, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`relative flex items-center gap-3 px-5 py-3 rounded-xl font-mono text-sm font-medium transition-all duration-200
        ${
          done
            ? "bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 cursor-default"
            : disabled
            ? "bg-slate-800/40 border border-slate-700/40 text-slate-600 cursor-not-allowed"
            : "bg-slate-700/70 border border-slate-500/40 text-white hover:bg-slate-600/70 hover:border-slate-400/60 active:scale-95 shadow-lg hover:shadow-slate-700/30"
        }`}
    >
      <span
        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0
          ${done ? "bg-emerald-500 text-white" : "bg-slate-600 text-slate-300"}`}
      >
        {done ? "✓" : step}
      </span>
      {loading ? (
        <span className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {label}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

function MitmBadge({ data }) {
  if (!data) return null;
  return (
    <div className="rounded-2xl border border-red-500/40 bg-red-950/30 p-4 mt-2">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">🕵️</span>
        <h3 className="text-sm font-semibold text-red-300">Mallory's Intercepted Keys</h3>
      </div>
      <KeyRow label="Mallory public key (sent to both)" value={data.mallory_public} />
      <div className="h-px bg-red-900/40 my-2" />
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-[10px] text-red-400 uppercase font-mono mb-1">Alice channel</p>
          <KeyRow label="Alice thinks shared =" value={data.alice_mallory_shared} />
          <KeyRow label="Mallory copy (Alice)" value={data.mallory_alice_shared} />
          <p className={`text-xs font-mono mt-1 ${data.alice_match ? "text-emerald-400" : "text-red-400"}`}>
            {data.alice_match ? "✅ keys match" : "❌ mismatch"}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-red-400 uppercase font-mono mb-1">Bob channel</p>
          <KeyRow label="Bob thinks shared =" value={data.bob_mallory_shared} />
          <KeyRow label="Mallory copy (Bob)" value={data.mallory_bob_shared} />
          <p className={`text-xs font-mono mt-1 ${data.bob_match ? "text-emerald-400" : "text-red-400"}`}>
            {data.bob_match ? "✅ keys match" : "❌ mismatch"}
          </p>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-red-300/80 font-mono leading-relaxed">
        ⚠ Mallory intercepts <em>all</em> messages. Alice and Bob each believe they share a key with each other — but both channels are owned by Mallory.
      </p>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────

export default function App() {
  const [bits] = useState(128);
  const [params, setParams] = useState(null);
  const [keys, setKeys] = useState(null);
  const [mitm, setMitm] = useState(null);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [mitmMode, setMitmMode] = useState(false);

  const load = async (key, fn) => {
    setLoading(key);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading("");
    }
  };

  const genParams = () =>
    load("params", async () => {
      const data = await apiFetch(`/generate-params?bits=${bits}`);
      setParams(data);
      setKeys(null);
      setMitm(null);
      setMitmMode(false);
    });

  const genKeys = () =>
    load("keys", async () => {
      const data = await apiFetch("/exchange-keys", {
        method: "POST",
        body: JSON.stringify({ p: params.p, g: params.g, bits }),
      });
      setKeys(data);
      setMitm(null);
      setMitmMode(false);
    });

  const simulate = () =>
    load("exchange", async () => {
      const data = await apiFetch("/exchange-keys", {
        method: "POST",
        body: JSON.stringify({ p: params.p, g: params.g, bits }),
      });
      setKeys(data);
      setMitm(null);
      setMitmMode(false);
    });

  const runMitm = () =>
    load("mitm", async () => {
      const data = await apiFetch("/mitm-attack", {
        method: "POST",
        body: JSON.stringify({ p: params.p, g: params.g }),
      });
      setMitm(data);
      setMitmMode(true);
    });

  const sharedMatch = keys?.match;

  return (
    <div className="min-h-screen bg-slate-950 text-white font-mono">
      {/* Grid background */}
      <div
        className="fixed inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, #64748b 1px, transparent 1px), linear-gradient(to bottom, #64748b 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="text-center mb-10">
          <p className="text-[10px] tracking-[0.4em] text-sky-500 uppercase mb-2">
            Cryptography Lab
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-1">
            Diffie–Hellman Key Exchange
          </h1>
          <p className="text-slate-500 text-xs">
            Interactive visualization of the DH protocol and MitM attack
          </p>
        </div>

        {/* Step Controls */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <StepButton
            step={1}
            label="Generate p & g"
            onClick={genParams}
            loading={loading === "params"}
            done={!!params}
          />
          <StepButton
            step={2}
            label="Generate Key Pairs"
            onClick={genKeys}
            loading={loading === "keys"}
            done={!!keys && !mitmMode}
            disabled={!params}
          />
          <StepButton
            step={3}
            label="Exchange & Compute"
            onClick={simulate}
            loading={loading === "exchange"}
            done={!!keys && sharedMatch && !mitmMode}
            disabled={!keys}
          />
          <button
            onClick={runMitm}
            disabled={!params || !!loading}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-mono text-sm font-medium border transition-all duration-200 active:scale-95
              ${
                !params || loading
                  ? "bg-slate-800/40 border-slate-700/40 text-slate-600 cursor-not-allowed"
                  : mitmMode
                  ? "bg-red-900/40 border-red-500/40 text-red-300 cursor-default"
                  : "bg-red-950/60 border-red-700/50 text-red-300 hover:bg-red-900/50 hover:border-red-500/60 shadow-lg"
              }`}
          >
            <span className="text-base">🕵️</span>
            {loading === "mitm" ? (
              <span className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 border-2 border-red-300/30 border-t-red-300 rounded-full animate-spin" />
                Simulating…
              </span>
            ) : (
              "Simulate MitM Attack"
            )}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 mx-auto max-w-lg rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-red-300 text-xs text-center">
            ⚠ {error}
          </div>
        )}

        {/* 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px_1fr] gap-5 items-start">

          {/* Alice */}
          <Panel
            title="Alice"
            icon="👩‍💻"
            color="blue"
            tag="Sender"
            keys={[
              {
                label: "Private key  a  (secret)",
                value: mitmMode ? mitm?.alice_private : keys?.alice_private,
                secret: true,
              },
              {
                label: "Public key  A = g^a mod p",
                value: mitmMode ? mitm?.alice_public : keys?.alice_public,
              },
              {
                label: mitmMode ? "Shared key (with Mallory!)" : "Shared secret  K",
                value: mitmMode ? mitm?.alice_mallory_shared : keys?.shared_key,
              },
            ]}
            highlight={
              keys && !mitmMode
                ? {
                    ok: sharedMatch,
                    text: sharedMatch
                      ? "✅ K = B^a mod p\n= g^(ab) mod p  ← correct"
                      : "❌ Key mismatch",
                  }
                : mitmMode
                ? {
                    ok: false,
                    text: "⚠ Alice believes she's talking to Bob.\nHer 'shared key' is with Mallory.",
                  }
                : undefined
            }
          />

          {/* Center: Public Network */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-slate-600/60 bg-slate-800/40 p-4">
              <div className="flex items-center gap-2 mb-3">
                <span>🌐</span>
                <h2 className="text-sm font-semibold text-slate-200">Public Network</h2>
                {mitmMode && (
                  <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full bg-red-900/50 border border-red-500/30 text-red-400">
                    COMPROMISED
                  </span>
                )}
              </div>
              <div className="h-px bg-slate-700/60 mb-3" />
              <KeyRow label="Prime modulus  p" value={params?.p} />
              <KeyRow label="Generator  g" value={params ? String(params.g) : null} />
              <KeyRow label="Key size (bits)" value={params ? String(params.bits) : null} />
            </div>

            {/* Flow arrows */}
            <div className="rounded-2xl border border-slate-700/40 bg-slate-800/30 p-4 flex flex-col gap-4">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 text-center">
                Key Transit
              </p>
              <FlowArrow
                label="Alice → Bob  (A)"
                value={mitmMode ? mitm?.alice_public : keys?.alice_public}
                direction="right"
                dimmed={!keys && !mitmMode && !mitm}
              />
              <div className="h-px bg-slate-700/40" />
              <FlowArrow
                label="Bob → Alice  (B)"
                value={mitmMode ? mitm?.bob_public : keys?.bob_public}
                direction="left"
                dimmed={!keys && !mitmMode && !mitm}
              />

              {mitmMode && (
                <>
                  <div className="h-px bg-red-900/40" />
                  <FlowArrow
                    label="Mallory (injected)"
                    value={mitm?.mallory_public}
                    direction="right"
                    dimmed={false}
                  />
                  <p className="text-[10px] text-red-400 font-mono text-center leading-relaxed">
                    Mallory replaces A and B with her own public key in both directions
                  </p>
                </>
              )}
            </div>

            {/* Math identity */}
            {keys && !mitmMode && (
              <div className="rounded-xl border border-sky-500/20 bg-sky-950/20 p-3 text-[10px] font-mono text-sky-300/80 leading-relaxed">
                <p className="text-sky-400 font-semibold mb-1">Why it works:</p>
                <p>Alice: K = B^a = (g^b)^a = g^ab</p>
                <p>Bob:   K = A^b = (g^a)^b = g^ab</p>
                <p className="mt-1 text-sky-500/60">
                  Finding a from A = g^a mod p is the Discrete Log Problem.
                </p>
              </div>
            )}
          </div>

          {/* Bob */}
          <Panel
            title="Bob"
            icon="👨‍💻"
            color="green"
            tag="Receiver"
            keys={[
              {
                label: "Private key  b  (secret)",
                value: mitmMode ? mitm?.bob_private : keys?.bob_private,
                secret: true,
              },
              {
                label: "Public key  B = g^b mod p",
                value: mitmMode ? mitm?.bob_public : keys?.bob_public,
              },
              {
                label: mitmMode ? "Shared key (with Mallory!)" : "Shared secret  K",
                value: mitmMode ? mitm?.bob_mallory_shared : keys?.shared_key,
              },
            ]}
            highlight={
              keys && !mitmMode
                ? {
                    ok: sharedMatch,
                    text: sharedMatch
                      ? "✅ K = A^b mod p\n= g^(ab) mod p  ← correct"
                      : "❌ Key mismatch",
                  }
                : mitmMode
                ? {
                    ok: false,
                    text: "⚠ Bob believes he's talking to Alice.\nHis 'shared key' is with Mallory.",
                  }
                : undefined
            }
          />
        </div>

        {/* MitM Detail Panel */}
        {mitmMode && mitm && <MitmBadge data={mitm} />}

        {/* Footer */}
        <p className="text-center text-slate-700 text-[10px] mt-10 tracking-widest uppercase">
          Diffie–Hellman Key Exchange · Cryptography Coursework
        </p>
      </div>
    </div>
  );
}
