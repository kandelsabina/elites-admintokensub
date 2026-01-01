"use client";

import React, { useEffect, useState } from "react";

const API_BASE = "https://elitesapp.eliteslogistics.com.np/api";

type Token = {
  _id: string;
  subscriptionCode: string;
  isActive: boolean;
  note?: string;      
  createdAt?: string; 
};

type SubscriberDetail = {
  plan: string;
  email: string;
  mobile: string;
};

export default function SubscriptionManager() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ price: "", expiry: "3 months", note: "" });
  const [modalToken, setModalToken] = useState<Token | null>(null);
  
  // New States for subscriber details
  const [subscriberDetail, setSubscriberDetail] = useState<SubscriberDetail | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);

  useEffect(() => {
    fetchTokens();
  }, []);

  function getAuthToken() {
    return typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  }

  async function fetchTokens() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/sub/token`, {
        headers: {
          accept: "application/json",
          Authorization: getAuthToken() || "",
        },
      });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      setTokens((data.data || []).reverse());
    } catch (err: any) {
      setError(err.message || "Failed to fetch tokens");
    } finally {
      setLoading(false);
    }
  }

 
  async function handleView(token: Token) {
    setModalToken(token);
    setSubscriberDetail(null);
    
  
    if (token.isActive) {
      setModalLoading(true);
      try {
        const res = await fetch(`${API_BASE}/sub/user?subscriberId=${token._id}`, {
          headers: {
            accept: "application/json",
            Authorization: getAuthToken() || "",
          },
        });
        const json = await res.json();
        if (json.sucess) {
          setSubscriberDetail(json.data);
        }
      } catch (err) {
        console.error("Error fetching subscriber details", err);
      } finally {
        setModalLoading(false);
      }
    }
  }
  function handleLogout() {
  // clear auth data
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  // redirect to login
  window.location.href = "/login";
}


  async function submitAddSubscriber(e: React.FormEvent) {
    e.preventDefault();
    if (!form.price || Number(form.price) <= 0) {
      setError("Price must be greater than 0");
      return;
    }
    if (!form.expiry || form.expiry.trim() === "") {
      setError("Please select a valid duration");
      return;
    }
    setActionLoadingId("create");
    setError(null);
    try {
      const body = {
        price: Number(form.price),
        note: form.note,
        expiry: form.expiry,
        isActive: true,
      };
      const res = await fetch(`${API_BASE}/sub/add-subscriber`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
          Authorization: getAuthToken() || "",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      await fetchTokens();
      setShowForm(false);
      setForm({ price: "", expiry: "3 months", note: "" });
    } catch (err: any) {
      setError(err.message || "Failed to create subscriber");
    } finally {
      setActionLoadingId(null);
    }
  }

  async function activateToken(token: Token) {
    setActionLoadingId(token._id);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/sub`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
          Authorization: getAuthToken() || "",
        },
        body: JSON.stringify({ subscriptionCode: token.subscriptionCode }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(`Server returned ${res.status}: ${t}`);
      }
      await fetchTokens();
    } catch (err: any) {
      setError(err.message || "Failed to activate token");
    } finally {
      setActionLoadingId(null);
    }
  }

  async function deactivateToken(token: Token) {
    setActionLoadingId(token._id);
    setError(null);
    try {
      const url = new URL(`${API_BASE}/sub`);
      url.searchParams.set("subscriberId", token._id);
      const res = await fetch(url.toString(), {
        method: "PATCH",
        headers: {
          accept: "application/json",
          Authorization: getAuthToken() || "",
        },
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(`Server returned ${res.status}: ${t}`);
      }
      await fetchTokens();
    } catch (err: any) {
      setError(err.message || "Failed to deactivate token");
    } finally {
      setActionLoadingId(null);
    }
  }

  function copyToClipboard(text: string, tokenId: string) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedTokenId(tokenId);
    setTimeout(() => setCopiedTokenId(null), 2000);
  }

  return (
    <section className="p-4 max-w-6xl mx-auto min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Subscription Tokens</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage subscription tokens, activate or deactivate users, and create new tokens.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md shadow-sm transition-colors"
            onClick={fetchTokens}
            aria-label="Refresh tokens"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 12a9 9 0 1 0-3 6.7" strokeLinecap="round" strokeLinejoin="round"></path>
              <path d="M21 12v-4" strokeLinecap="round" strokeLinejoin="round"></path>
            </svg>
            Refresh
          </button>

          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md shadow transition-colors"
            aria-expanded={showForm}
          >
            {showForm ? (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"></path>
                </svg>
                Close
              </>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round"></path>
                </svg>
                Add Subscriber
              </>
            )}
          </button>
        <button
  onClick={handleLogout}
  className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md"
>
  Logout
</button>

        </div>
      </header>

      {showForm && (
        <form onSubmit={submitAddSubscriber} className="mb-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-md p-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex flex-col">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Price (Rs)</span>
              <input
                required
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                type="number"
                min={1}
                className="mt-1 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 dark:text-white"
                placeholder="2000"
              />
            </label>

            <label className="flex flex-col">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Duration</span>
              <select
                value={form.expiry}
                onChange={(e) => setForm((f) => ({ ...f, expiry: e.target.value }))}
                className="mt-1 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 dark:text-white"
              >
                <option>3 months</option>
                <option>6 months</option>
                <option>1 year</option>
                <option>2 years</option>
                <option>3 years</option>
                <option>4 years</option>
                <option>5 years</option>
              </select>
            </label>

            <label className="flex flex-col md:col-span-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Note</span>
              <textarea
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                className="mt-1 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md h-24 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 dark:text-white"
                placeholder="Optional note"
              />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md shadow"
              disabled={actionLoadingId === "create"}
            >
              {actionLoadingId === "create" ? "Creating..." : "Create Subscriber"}
            </button>
            <button type="button" className="px-4 py-2 rounded-md bg-slate-50 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <main>
        {loading ? (
          <div className="py-8 text-center text-slate-500 dark:text-slate-400">Loading tokens...</div>
        ) : error ? (
          <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900 text-red-700 dark:text-red-400 mb-4">{error}</div>
        ) : tokens.length === 0 ? (
          <div className="p-4 text-center text-slate-500 dark:text-slate-400">No tokens found.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tokens.map((t) => (
              <article
                key={t._id}
                className={`relative rounded-lg border shadow-sm p-4 transition-all transform hover:-translate-y-1 ${
                  t.isActive
                    ? "border-green-200 dark:border-green-900 bg-gradient-to-b from-green-50 to-white dark:from-green-950/20 dark:to-slate-900"
                    : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900"
                }`}
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1 pr-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`flex-none w-10 h-10 rounded-md flex items-center justify-center text-white font-semibold ${
                          t.isActive ? "bg-green-600" : "bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-400"
                        }`}
                        aria-hidden
                      >
                        {t.subscriptionCode.slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Subscription</div>
                        <div className="mt-1 font-mono text-sm text-slate-800 dark:text-slate-200 break-all">{t.subscriptionCode}</div>
                      </div>
                    </div>

                    <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">Created At</div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                      {t.createdAt ? new Date(t.createdAt).toLocaleString() : "N/A"}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(t.subscriptionCode, t._id)}
                        className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
                        aria-label="Copy token"
                      >
                        {copiedTokenId === t._id ? (
                          <svg className="w-4 h-4 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <rect x="9" y="9" width="11" height="11" rx="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </button>
                      <KebabMenu
                        token={t}
                        onView={() => handleView(t)}
                        onActivate={() => activateToken(t)}
                        onDeactivate={() => deactivateToken(t)}
                        disabled={actionLoadingId === t._id}
                      />
                    </div>
                    <div
                      className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        t.isActive ? "bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-400" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {t.isActive ? "Active" : "Inactive"}
                    </div>
                  </div>
                </div>
                {t.isActive && <div className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-green-100 dark:ring-green-900/50" />}
              </article>
            ))}
          </div>
        )}
      </main>

      {modalToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Token details</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">Full details for this subscription token.</p>
              </div>
              <button className="p-2 rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setModalToken(null)} aria-label="Close">
                ✕
              </button>
            </div>

            <div className="p-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Code</div>
                <div className="font-mono mt-1 text-slate-900 dark:text-slate-100">{modalToken.subscriptionCode}</div>
              </div>
              
              {/* Subscriber Details Section - Only shows if token isActive */}
              {modalToken.isActive && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-400 mb-2 uppercase">Subscribed User Details</h4>
                  {modalLoading ? (
                    <div className="text-xs text-slate-500 italic">Fetching user data...</div>
                  ) : subscriberDetail ? (
                    <div className="grid grid-cols-2 gap-y-3">
                      <div>
                        <div className="text-xs text-slate-500">Email</div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">{subscriberDetail.email}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Mobile</div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">{subscriberDetail.mobile}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Plan</div>
                        <div className="font-medium text-indigo-600 dark:text-indigo-400 uppercase">{subscriberDetail.plan}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">No linked user found for this active token.</div>
                  )}
                </div>
              )}

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">ID</div>
                <div className="mt-1">{modalToken._id}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Status</div>
                <div className="mt-1">{modalToken.isActive ? "Active" : "Inactive"}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Note</div>
                <div className="mt-1">{modalToken.note || "N/A"}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Created At</div>
                <div className="mt-1">{modalToken.createdAt ? new Date(modalToken.createdAt).toLocaleString() : "N/A"}</div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button className="px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setModalToken(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function KebabMenu({ token, onView, onActivate, onDeactivate, disabled }: any) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onDoc() { setOpen(false); }
    if (open) document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, [open]);

  return (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((s) => !s); }}
        className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <svg className="w-5 h-5 text-slate-600 dark:text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <circle cx="12" cy="5" r="1.5"></circle>
          <circle cx="12" cy="12" r="1.5"></circle>
          <circle cx="12" cy="19" r="1.5"></circle>
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-md shadow-lg z-50 overflow-hidden">
          <button onClick={() => { onView(); setOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">View</button>
          {token.isActive ? (
            <button onClick={() => { onDeactivate(); setOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200" disabled={disabled}>Deactivate</button>
          ) : (
            <button onClick={() => { onActivate(); setOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200" disabled={disabled}>Activate</button>
          )}
        </div>
      )}
    </div>
  );
}