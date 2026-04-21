"use client";

import React, { useState, useEffect, useRef } from "react";
import { Sparkles, Archive, Trash2, Star, Loader2, Copy, Check, Newspaper, ExternalLink, RefreshCw, Palette, Eye, X, Send, Plus, Users, Filter, Clock } from "lucide-react";

const DEFAULT_CLIENTS = [
  { id: "megans", name: "Megan's Restaurants", tag: "HOSPITALITY", accent: "#D4412C", context: "UK restaurant chain — brunch, garden dining, warm personable brand. Year-round retainer. Seasonal menus, social, event graphics, signage, packaging.", lens: "Seasonal hooks, calendar moments, loyalty ideas, social-first content, sustainability, photography direction, merch drops." },
  { id: "oxford", name: "Oxford Shirt Company", tag: "HERITAGE APPAREL", accent: "#1B4B73", context: "Heritage British shirtmaker. Considered, classic brand identity. Lookbooks, seasonal campaigns, product launches, editorial, collateral.", lens: "Seasonal capsules, heritage storytelling, craft content, editorial photography, collaborations, made-in-Britain angles." },
  { id: "netflix", name: "Netflix (Awards)", tag: "ENTERTAINMENT", accent: "#E50914", context: "Awards-season creative for Netflix. Oscars, BAFTAs, Emmys. FYC campaigns, event design, trade ads.", lens: "Awards calendar, FYC deadlines, trade press coverage, craft recognition, talent-led storytelling." },
  { id: "amazon", name: "Amazon Strategic Services", tag: "EVENTS", accent: "#FF9900", context: "Event design and branding for Amazon's strategic events. Corporate gatherings, internal summits, executive events.", lens: "Corporate event moments, tech industry calendar, executive communications, internal brand expressions." },
];

const DEFAULT_STUDIOS = ["Pentagram", "DixonBaxi", "ManvsMachine", "Koto Studio", "Mother Design", "Collins", "Made Thought", "Ragged Edge"];
const DEFAULT_PUBLICATIONS = ["It's Nice That", "Creative Review", "Brand New (UnderConsideration)", "AIGA Eye on Design", "Dezeen", "Fonts In Use", "Wallpaper*"];

const CARD_TONES = ["#FAF6EF", "#F2EDE0", "#EDE7D6", "#F6F1E4"];

const ITEM_TYPES = {
  idea:  { label: "Idea",        icon: Sparkles,  color: "#1A1814" },
  news:  { label: "AI News",     icon: Newspaper, color: "#2D7D4F" },
  trend: { label: "Trend",       icon: Palette,   color: "#7D2D68" },
  inspo: { label: "Inspiration", icon: Eye,       color: "#C77D1A" },
};

const LS_KEYS = {
  feed: "ameyco_feed_v1",
  clients: "ameyco_clients_v1",
  studios: "ameyco_studios_v1",
  publications: "ameyco_publications_v1",
  briefing: "ameyco_briefing_v1",
};

function lsGet(key) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

async function apiCall(endpoint, body) {
  const r = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok || !data.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data.data;
}

export default function IdeasHub() {
  const [clients, setClients] = useState(DEFAULT_CLIENTS);
  const [studios, setStudios] = useState(DEFAULT_STUDIOS);
  const [publications, setPublications] = useState(DEFAULT_PUBLICATIONS);
  const [feed, setFeed] = useState([]);
  const [briefing, setBriefing] = useState(null);
  const [briefingUpdatedAt, setBriefingUpdatedAt] = useState(null);

  const [loading, setLoading] = useState(null);
  const [filter, setFilter] = useState({ client: "all", type: "all" });
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState(null);
  const [showClientManager, setShowClientManager] = useState(false);
  const [showSourcesManager, setShowSourcesManager] = useState(false);
  const [pitchModal, setPitchModal] = useState(null);
  const [pitchLoading, setPitchLoading] = useState(false);
  const [pitchCopied, setPitchCopied] = useState(false);

  const hasLoaded = useRef(false);

  useEffect(() => {
    const f = lsGet(LS_KEYS.feed);
    const c = lsGet(LS_KEYS.clients);
    const s = lsGet(LS_KEYS.studios);
    const p = lsGet(LS_KEYS.publications);
    const b = lsGet(LS_KEYS.briefing);
    if (Array.isArray(f)) setFeed(f);
    if (Array.isArray(c) && c.length > 0) setClients(c);
    if (Array.isArray(s) && s.length > 0) setStudios(s);
    if (Array.isArray(p) && p.length > 0) setPublications(p);
    if (b?.briefing) { setBriefing(b.briefing); setBriefingUpdatedAt(b.updatedAt); }
    hasLoaded.current = true;
  }, []);

  useEffect(() => { if (hasLoaded.current) lsSet(LS_KEYS.feed, feed); }, [feed]);
  useEffect(() => { if (hasLoaded.current) lsSet(LS_KEYS.clients, clients); }, [clients]);
  useEffect(() => { if (hasLoaded.current) lsSet(LS_KEYS.studios, studios); }, [studios]);
  useEffect(() => { if (hasLoaded.current) lsSet(LS_KEYS.publications, publications); }, [publications]);
  useEffect(() => { if (hasLoaded.current) lsSet(LS_KEYS.briefing, { briefing, updatedAt: briefingUpdatedAt }); }, [briefing, briefingUpdatedAt]);

  const clientMap = Object.fromEntries(clients.map((c) => [c.id, c]));
  const randomTone = () => CARD_TONES[Math.floor(Math.random() * CARD_TONES.length)];
  const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  async function generateIdeas(streamClientId) {
    setLoading(streamClientId); setError(null);
    try {
      const existingTitles = feed.filter((i) => i.type === "idea" && i.clients?.includes(streamClientId) && !i.archived).slice(0, 10).map((i) => i.title);
      const data = await apiCall("/api/generate", { action: "ideas", clients, streamClientId, existingTitles });
      const newItems = (data.ideas || []).map((idea) => ({
        id: newId(), type: "idea", clients: [streamClientId],
        title: idea.title, hook: idea.hook, deliverable: idea.deliverable, pitch: idea.pitch,
        createdAt: new Date().toISOString(), starred: false, archived: false, tone: randomTone(),
      }));
      setFeed((prev) => [...newItems, ...prev]);
    } catch (e) { setError(`Ideas failed: ${e.message}`); }
    finally { setLoading(null); }
  }

  async function generateNews() {
    setLoading("news"); setError(null);
    try {
      const data = await apiCall("/api/generate", { action: "news", clients });
      const newItems = (data.items || []).map((item) => ({
        id: newId(), type: "news",
        clients: Array.isArray(item.clients) ? item.clients.filter((id) => clientMap[id]) : [],
        title: item.headline, summary: item.summary, why_it_matters: item.why_it_matters,
        source: item.source, url: item.url, category: item.category,
        createdAt: new Date().toISOString(), starred: false, archived: false,
      }));
      setFeed((prev) => [...newItems, ...prev]);
    } catch (e) { setError(`News failed: ${e.message}`); }
    finally { setLoading(null); }
  }

  async function generateTrends() {
    setLoading("trends"); setError(null);
    try {
      const data = await apiCall("/api/generate", { action: "trends", clients, publications });
      const newItems = (data.items || []).map((item) => ({
        id: newId(), type: "trend",
        clients: Array.isArray(item.clients) ? item.clients.filter((id) => clientMap[id]) : [],
        title: item.name, summary: item.summary, example: item.example, application: item.application,
        source: item.source, url: item.url, category: item.category,
        createdAt: new Date().toISOString(), starred: false, archived: false,
      }));
      setFeed((prev) => [...newItems, ...prev]);
    } catch (e) { setError(`Trends failed: ${e.message}`); }
    finally { setLoading(null); }
  }

  async function generateInspo() {
    setLoading("inspo"); setError(null);
    try {
      const data = await apiCall("/api/generate", { action: "inspo", clients, studios, publications });
      const newItems = (data.items || []).map((item) => ({
        id: newId(), type: "inspo",
        clients: Array.isArray(item.clients) ? item.clients.filter((id) => clientMap[id]) : [],
        title: `${item.studio} × ${item.project}`, studio: item.studio, project: item.project,
        summary: item.summary, takeaway: item.takeaway,
        source: item.source, url: item.url, category: item.category,
        createdAt: new Date().toISOString(), starred: false, archived: false,
      }));
      setFeed((prev) => [...newItems, ...prev]);
    } catch (e) { setError(`Inspiration failed: ${e.message}`); }
    finally { setLoading(null); }
  }

  async function generateBriefing() {
    setLoading("briefing"); setError(null);
    try {
      const data = await apiCall("/api/briefing", { clients });
      setBriefing(data.briefing);
      setBriefingUpdatedAt(new Date().toISOString());
    } catch (e) { setError(`Briefing failed: ${e.message}`); }
    finally { setLoading(null); }
  }

  function openPitch(item) { setPitchModal({ item, clientId: null, generated: null }); setError(null); }

  async function generatePitch(clientId) {
    const { item } = pitchModal;
    setPitchLoading(true); setError(null);
    setPitchModal((prev) => ({ ...prev, clientId }));
    try {
      const data = await apiCall("/api/generate", { action: "pitch", clients, clientId, item });
      setPitchModal((prev) => ({ ...prev, generated: data }));
    } catch (e) { setError(`Pitch failed: ${e.message}`); }
    finally { setPitchLoading(false); }
  }

  async function copyEmail() {
    if (!pitchModal?.generated?.email) return;
    try { await navigator.clipboard.writeText(pitchModal.generated.email); setPitchCopied(true); setTimeout(() => setPitchCopied(false), 1500); } catch {}
  }

  function savePitchAsIdea() {
    if (!pitchModal?.generated) return;
    const { generated, clientId } = pitchModal;
    const newItem = {
      id: newId(), type: "idea", clients: [clientId],
      title: generated.title, hook: generated.angle, deliverable: generated.deliverable, pitch: generated.email,
      createdAt: new Date().toISOString(), starred: true, archived: false, tone: randomTone(),
    };
    setFeed((prev) => [newItem, ...prev]);
    setPitchModal(null);
  }

  const toggleStar = (id) => setFeed((p) => p.map((i) => i.id === id ? { ...i, starred: !i.starred } : i));
  const archive    = (id) => setFeed((p) => p.map((i) => i.id === id ? { ...i, archived: !i.archived } : i));
  const remove     = (id) => setFeed((p) => p.filter((i) => i.id !== id));
  const tagClient  = (id, clientId) => setFeed((p) => p.map((i) => i.id === id ? { ...i, clients: i.clients?.includes(clientId) ? i.clients.filter((c) => c !== clientId) : [...(i.clients || []), clientId] } : i));
  const copyItemText = async (item) => {
    const text = item.pitch || `${item.title}\n\n${item.summary || item.hook || ""}\n\n${item.why_it_matters || item.application || item.takeaway || ""}`;
    try { await navigator.clipboard.writeText(text); setCopiedId(item.id); setTimeout(() => setCopiedId(null), 1500); } catch {}
  };

  const visibleFeed = feed.filter((item) => {
    if (item.archived) return filter.type === "archived";
    if (filter.type !== "all" && filter.type !== "starred" && filter.type !== "archived" && item.type !== filter.type) return false;
    if (filter.type === "starred" && !item.starred) return false;
    if (filter.client !== "all") {
      if (filter.client === "untagged") { if (item.clients?.length > 0) return false; }
      else { if (!item.clients?.includes(filter.client)) return false; }
    }
    return true;
  });

  const counts = {
    all: feed.filter((i) => !i.archived).length,
    starred: feed.filter((i) => i.starred && !i.archived).length,
    archived: feed.filter((i) => i.archived).length,
  };

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Late night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-screen w-full">
      <header className="border-b-2 border-black sticky top-0 z-30" style={{ background: "#F4EFE4" }}>
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="mono text-[10px] tracking-[0.3em] opacity-60">
                AMEY&CO · {new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).toUpperCase()}
              </div>
              <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.75rem)", fontWeight: 900, lineHeight: 0.95, letterSpacing: "-0.03em", marginTop: "0.25rem" }}>
                The Feed<em style={{ fontWeight: 400, fontStyle: "italic", opacity: 0.5 }}>.</em>
              </h1>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setShowClientManager(true)} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border-2 border-black flex items-center gap-1.5">
                <Users size={12} />CLIENTS ({clients.length})
              </button>
              <button onClick={() => setShowSourcesManager(true)} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border-2 border-black flex items-center gap-1.5">
                <Eye size={12} />SOURCES ({studios.length + publications.length})
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className="border-b-2 border-black" style={{ background: "#1A1814", color: "#F4EFE4" }}>
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-6">
          <div className="flex items-center justify-between gap-4 mb-3 flex-wrap">
            <div className="mono text-[10px] tracking-[0.3em] opacity-60">☕ {greeting.toUpperCase()}, WILL {briefingUpdatedAt && `· BRIEFED ${new Date(briefingUpdatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase()}`}</div>
            <button onClick={generateBriefing} disabled={loading === "briefing"} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border border-white/40 flex items-center gap-1.5">
              {loading === "briefing" ? <><Loader2 className="animate-spin" size={11} />BRIEFING…</> : <><RefreshCw size={11} />{briefing ? "REFRESH BRIEFING" : "GENERATE BRIEFING"}</>}
            </button>
          </div>
          {briefing ? (
            <div className="grid md:grid-cols-12 gap-5">
              <div className="md:col-span-7">
                <div className="mono text-[9px] tracking-[0.3em] opacity-50 mb-1">⚡ HEADLINE</div>
                <p style={{ fontSize: "clamp(1.1rem, 2vw, 1.5rem)", fontWeight: 500, lineHeight: 1.2, letterSpacing: "-0.01em" }}>{briefing.headline}</p>
              </div>
              <div className="md:col-span-5 md:border-l md:border-white/20 md:pl-5">
                <div className="mono text-[9px] tracking-[0.3em] opacity-50 mb-1">💡 ONE BIG IDEA {briefing.one_big_idea?.for_client && clientMap[briefing.one_big_idea.for_client] ? `· ${clientMap[briefing.one_big_idea.for_client].name.toUpperCase()}` : ""}</div>
                <div style={{ fontSize: "1rem", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{briefing.one_big_idea?.title}</div>
                <p style={{ fontSize: "0.85rem", lineHeight: 1.4, opacity: 0.8, marginTop: "0.4rem", fontStyle: "italic" }}>{briefing.one_big_idea?.pitch}</p>
              </div>
              <div className="md:col-span-12 pt-3 border-t border-white/20 grid md:grid-cols-3 gap-4">
                <div>
                  <div className="mono text-[9px] tracking-[0.3em] opacity-50 mb-1">📅 THIS WEEK</div>
                  <ul className="space-y-1">
                    {briefing.today_matters?.map((it, i) => (<li key={i} style={{ fontSize: "0.85rem", lineHeight: 1.35 }}>· {it}</li>))}
                  </ul>
                </div>
                <div>
                  <div className="mono text-[9px] tracking-[0.3em] opacity-50 mb-1">🎨 TREND RADAR</div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.2rem" }}>{briefing.one_trend?.name}</div>
                  <p style={{ fontSize: "0.8rem", lineHeight: 1.4, opacity: 0.8 }}>{briefing.one_trend?.note}</p>
                </div>
                <div>
                  <div className="mono text-[9px] tracking-[0.3em] opacity-50 mb-1">✓ QUICK WINS</div>
                  <ul className="space-y-1">
                    {briefing.quick_wins?.map((w, i) => (<li key={i} style={{ fontSize: "0.8rem", lineHeight: 1.35 }}>· {w}</li>))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="mono text-xs opacity-60 py-3">{loading === "briefing" ? "Brewing today's briefing — takes 30-60 seconds…" : "No briefing yet. Hit generate to start your day."}</div>
          )}
        </div>
      </section>

      <section className="border-b-2 border-black">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-5">
          <div className="flex flex-wrap gap-2 items-center mb-4">
            <div className="mono text-[10px] tracking-[0.3em] opacity-60 mr-1">+ ADD TO FEED</div>
            {clients.map((c) => (
              <button key={c.id} onClick={() => generateIdeas(c.id)} disabled={loading !== null} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border-2 border-black flex items-center gap-1.5" style={{ background: loading === c.id ? c.accent : "#1A1814", color: "#F4EFE4" }}>
                {loading === c.id ? <Loader2 className="animate-spin" size={11} /> : <Sparkles size={11} />}
                {c.name.toUpperCase()} IDEAS
              </button>
            ))}
            <button onClick={generateNews} disabled={loading !== null} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border-2 border-black flex items-center gap-1.5" style={{ background: loading === "news" ? "#2D7D4F" : "#1A1814", color: "#F4EFE4" }}>
              {loading === "news" ? <Loader2 className="animate-spin" size={11} /> : <Newspaper size={11} />}AI NEWS
            </button>
            <button onClick={generateTrends} disabled={loading !== null} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border-2 border-black flex items-center gap-1.5" style={{ background: loading === "trends" ? "#7D2D68" : "#1A1814", color: "#F4EFE4" }}>
              {loading === "trends" ? <Loader2 className="animate-spin" size={11} /> : <Palette size={11} />}TRENDS
            </button>
            <button onClick={generateInspo} disabled={loading !== null} className="interactive btn-press mono text-[10px] tracking-[0.2em] px-3 py-2 border-2 border-black flex items-center gap-1.5" style={{ background: loading === "inspo" ? "#C77D1A" : "#1A1814", color: "#F4EFE4" }}>
              {loading === "inspo" ? <Loader2 className="animate-spin" size={11} /> : <Eye size={11} />}INSPIRATION
            </button>
          </div>
          {error && <div className="mono text-xs px-3 py-2 border-2 border-red-700 text-red-800 mb-3" style={{ background: "#FEE" }}>{error}</div>}

          <div className="flex flex-wrap gap-3 items-center pt-3 border-t border-black/15">
            <div className="flex flex-wrap gap-1.5 items-center">
              <Filter size={12} className="opacity-60 mr-1" />
              <span className="mono text-[10px] tracking-[0.25em] opacity-60 mr-1">CLIENT</span>
              <FilterChip label={`All · ${counts.all}`} active={filter.client === "all"} onClick={() => setFilter({ ...filter, client: "all" })} />
              {clients.map((c) => (
                <FilterChip key={c.id} label={c.name} dot={c.accent} active={filter.client === c.id} onClick={() => setFilter({ ...filter, client: c.id })} />
              ))}
              <FilterChip label="Untagged" active={filter.client === "untagged"} onClick={() => setFilter({ ...filter, client: "untagged" })} />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 items-center mt-2">
            <span className="mono text-[10px] tracking-[0.25em] opacity-60 mr-1 ml-[18px]">TYPE</span>
            <FilterChip label="All" active={filter.type === "all"} onClick={() => setFilter({ ...filter, type: "all" })} />
            <FilterChip label={`★ Starred · ${counts.starred}`} active={filter.type === "starred"} onClick={() => setFilter({ ...filter, type: "starred" })} />
            {Object.entries(ITEM_TYPES).map(([k, v]) => (
              <FilterChip key={k} label={v.label} dot={v.color} active={filter.type === k} onClick={() => setFilter({ ...filter, type: k })} />
            ))}
            <FilterChip label={`Archived · ${counts.archived}`} active={filter.type === "archived"} onClick={() => setFilter({ ...filter, type: "archived" })} />
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        {visibleFeed.length === 0 ? (
          <div className="py-20 text-center">
            <div style={{ fontSize: "clamp(1.8rem, 4vw, 3rem)", fontWeight: 300, fontStyle: "italic", letterSpacing: "-0.02em", opacity: 0.3 }}>
              {feed.length === 0 ? "A blank page." : "Nothing here."}
            </div>
            <div className="mono text-[11px] tracking-[0.2em] opacity-50 mt-3">
              {feed.length === 0 ? "ADD SOMETHING TO THE FEED ABOVE" : "TRY DIFFERENT FILTERS"}
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleFeed.map((item, idx) => (
              <FeedCard key={item.id} item={item} idx={idx} clientMap={clientMap} clients={clients}
                onStar={() => toggleStar(item.id)} onArchive={() => archive(item.id)} onRemove={() => remove(item.id)}
                onCopy={() => copyItemText(item)} onPitch={() => openPitch(item)} onTagClient={(cid) => tagClient(item.id, cid)}
                copied={copiedId === item.id} />
            ))}
          </div>
        )}
      </main>

      {showClientManager && <ClientManager clients={clients} setClients={setClients} close={() => setShowClientManager(false)} />}
      {showSourcesManager && <SourcesManager studios={studios} setStudios={setStudios} publications={publications} setPublications={setPublications} close={() => setShowSourcesManager(false)} />}

      {pitchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" style={{ background: "rgba(26,24,20,0.7)" }} onClick={() => setPitchModal(null)}>
          <div className="modal-content border-2 border-black w-full max-w-2xl" style={{ background: "#F4EFE4", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="border-b-2 border-black p-5 flex items-start justify-between sticky top-0" style={{ background: "#F4EFE4" }}>
              <div className="pr-4">
                <div className="mono text-[10px] tracking-[0.3em] opacity-60">PITCH THIS</div>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.2 }}>{pitchModal.item.title}</h3>
              </div>
              <button onClick={() => setPitchModal(null)} className="p-2 interactive"><X size={18} /></button>
            </div>
            <div className="p-5">
              {!pitchModal.generated && !pitchLoading && (
                <>
                  <div className="mono text-[10px] tracking-[0.3em] opacity-60 mb-3">WHICH CLIENT?</div>
                  <div className="grid gap-2">
                    {clients.map((c) => (
                      <button key={c.id} onClick={() => generatePitch(c.id)} className="interactive btn-press text-left p-3 border-2 border-black flex items-center justify-between" style={{ background: "#1A1814", color: "#F4EFE4" }}>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: c.accent }} />
                          <div>
                            <div className="mono text-[9px] tracking-[0.25em] opacity-60">{c.tag}</div>
                            <div style={{ fontSize: "1rem", fontWeight: 600 }}>{c.name}</div>
                          </div>
                        </div>
                        <Send size={14} style={{ color: c.accent }} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {pitchLoading && (
                <div className="py-16 text-center">
                  <Loader2 className="animate-spin mx-auto mb-3" size={26} />
                  <div className="mono text-[11px] tracking-[0.2em] opacity-60">CRAFTING YOUR PITCH…</div>
                </div>
              )}
              {error && !pitchModal.generated && <div className="mono text-xs px-3 py-2 border-2 border-red-700 text-red-800 mt-3" style={{ background: "#FEE" }}>{error}</div>}
              {pitchModal.generated && (
                <>
                  <div className="mb-4">
                    <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">FOR {clientMap[pitchModal.clientId]?.name.toUpperCase()}</div>
                    <h4 style={{ fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em" }}>{pitchModal.generated.title}</h4>
                    <p style={{ fontSize: "0.9rem", lineHeight: 1.4, fontStyle: "italic", opacity: 0.75, marginTop: "0.4rem" }}>{pitchModal.generated.angle}</p>
                  </div>
                  <div className="mb-4">
                    <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">DELIVERABLE</div>
                    <p style={{ fontSize: "0.88rem", lineHeight: 1.45 }}>{pitchModal.generated.deliverable}</p>
                  </div>
                  <div className="mb-4 p-4 border-2 border-black" style={{ background: "#FAF6EF" }}>
                    <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-2">READY-TO-SEND EMAIL</div>
                    <pre style={{ fontSize: "0.85rem", lineHeight: 1.5, whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{pitchModal.generated.email}</pre>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={copyEmail} className="interactive btn-press border-2 border-black px-4 py-2.5 flex items-center gap-2 mono text-[11px] tracking-[0.2em]" style={{ background: "#1A1814", color: "#F4EFE4" }}>
                      {pitchCopied ? <><Check size={12} />COPIED</> : <><Copy size={12} />COPY EMAIL</>}
                    </button>
                    <button onClick={savePitchAsIdea} className="interactive btn-press border-2 border-black px-4 py-2.5 flex items-center gap-2 mono text-[11px] tracking-[0.2em]" style={{ background: "transparent" }}>
                      <Star size={12} />SAVE TO FEED
                    </button>
                    <button onClick={() => setPitchModal({ ...pitchModal, generated: null, clientId: null })} className="interactive btn-press mono text-[11px] tracking-[0.2em] px-4 py-2.5 opacity-60">
                      TRY ANOTHER CLIENT
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-black/20 mt-10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-5 flex flex-wrap gap-4 justify-between items-center">
          <div className="mono text-[10px] tracking-[0.3em] opacity-50">AMEY&CO · YOUR DAILY HUB</div>
          <div className="mono text-[10px] tracking-[0.3em] opacity-50">BUILT FOR MORNINGS.</div>
        </div>
      </footer>
    </div>
  );
}

function FilterChip({ label, active, onClick, dot }) {
  return (
    <button onClick={onClick} className="interactive mono text-[10px] tracking-[0.2em] px-2.5 py-1.5 border flex items-center gap-1.5" style={{ borderColor: active ? "#1A1814" : "rgba(26,24,20,0.2)", background: active ? "#1A1814" : "transparent", color: active ? "#F4EFE4" : "#1A1814" }}>
      {dot && <span className="w-1.5 h-1.5 rounded-full" style={{ background: dot }} />}
      {label.toUpperCase()}
    </button>
  );
}

function FeedCard({ item, idx, clientMap, clients, onStar, onArchive, onRemove, onCopy, onPitch, onTagClient, copied }) {
  const [showClientPicker, setShowClientPicker] = useState(false);
  const type = ITEM_TYPES[item.type];
  const Icon = type?.icon || Sparkles;
  const tone = item.tone || CARD_TONES[idx % CARD_TONES.length];
  const accent = type?.color || "#1A1814";

  const timeAgo = (iso) => {
    const diff = Date.now() - new Date(iso).getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  return (
    <article className="card-enter border-2 border-black p-5 flex flex-col" style={{ background: tone, animationDelay: `${Math.min(idx * 30, 300)}ms`, boxShadow: `4px 4px 0 ${accent}` }}>
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-black/15">
        <div className="mono text-[9px] tracking-[0.25em] px-2 py-1 font-bold flex items-center gap-1.5" style={{ background: accent, color: "#F4EFE4" }}>
          <Icon size={10} />{type?.label.toUpperCase()}
        </div>
        <div className="mono text-[9px] opacity-50 flex items-center gap-1"><Clock size={9} />{timeAgo(item.createdAt)}</div>
      </div>

      <div className="flex flex-wrap gap-1 mb-3 items-center">
        {item.clients?.map((cid) => {
          const c = clientMap[cid];
          if (!c) return null;
          return (
            <span key={cid} onClick={() => onTagClient(cid)} className="interactive mono text-[9px] tracking-[0.15em] px-2 py-0.5 border flex items-center gap-1" style={{ borderColor: c.accent, color: c.accent, background: "rgba(255,255,255,0.4)" }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: c.accent }} />
              {c.name}
              <X size={8} />
            </span>
          );
        })}
        <button onClick={() => setShowClientPicker(!showClientPicker)} className="interactive mono text-[9px] tracking-[0.15em] px-2 py-0.5 border border-dashed border-black/40 flex items-center gap-1 opacity-70 hover:opacity-100">
          <Plus size={9} />TAG
        </button>
      </div>
      {showClientPicker && (
        <div className="mb-3 p-2 border border-black/30" style={{ background: "rgba(255,255,255,0.4)" }}>
          <div className="flex flex-wrap gap-1">
            {clients.filter((c) => !item.clients?.includes(c.id)).map((c) => (
              <button key={c.id} onClick={() => { onTagClient(c.id); setShowClientPicker(false); }} className="interactive mono text-[9px] tracking-[0.15em] px-2 py-0.5 border flex items-center gap-1" style={{ borderColor: c.accent, color: c.accent }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: c.accent }} />{c.name}
              </button>
            ))}
            {clients.filter((c) => !item.clients?.includes(c.id)).length === 0 && <span className="mono text-[9px] opacity-50 px-1">All tagged.</span>}
          </div>
        </div>
      )}

      <h3 style={{ fontSize: "1.2rem", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em", marginBottom: "0.5rem" }}>{item.title}</h3>

      {item.type === "idea" && (
        <>
          <p style={{ fontStyle: "italic", fontSize: "0.9rem", lineHeight: 1.4, opacity: 0.75, marginBottom: "0.75rem" }}>{item.hook}</p>
          <div className="mb-3"><div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">DELIVERABLE</div><p style={{ fontSize: "0.85rem", lineHeight: 1.45 }}>{item.deliverable}</p></div>
          <div className="mb-3 p-2.5 border border-black/15" style={{ background: "rgba(26,24,20,0.04)" }}>
            <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">PITCH</div>
            <p style={{ fontSize: "0.8rem", lineHeight: 1.45, fontStyle: "italic", whiteSpace: "pre-wrap" }}>{item.pitch}</p>
          </div>
        </>
      )}
      {item.type === "news" && (
        <>
          <p style={{ fontSize: "0.9rem", lineHeight: 1.45, marginBottom: "0.75rem" }}>{item.summary}</p>
          <div className="mb-3 p-2.5 border-l-2" style={{ borderColor: accent, background: "rgba(26,24,20,0.03)" }}>
            <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">WHY IT MATTERS</div>
            <p style={{ fontSize: "0.8rem", lineHeight: 1.45, fontStyle: "italic" }}>{item.why_it_matters}</p>
          </div>
          <div className="mono text-[9px] opacity-60 mb-2">{item.category} · {item.source}</div>
        </>
      )}
      {item.type === "trend" && (
        <>
          <p style={{ fontSize: "0.9rem", lineHeight: 1.45, marginBottom: "0.75rem" }}>{item.summary}</p>
          {item.example && <div className="mb-2"><div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">SEEN IN THE WILD</div><p style={{ fontSize: "0.85rem", lineHeight: 1.4, fontStyle: "italic" }}>{item.example}</p></div>}
          <div className="mb-3 p-2.5 border-l-2" style={{ borderColor: accent, background: "rgba(26,24,20,0.03)" }}>
            <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">APPLY</div>
            <p style={{ fontSize: "0.8rem", lineHeight: 1.45 }}>{item.application}</p>
          </div>
          <div className="mono text-[9px] opacity-60 mb-2">{item.category} · {item.source}</div>
        </>
      )}
      {item.type === "inspo" && (
        <>
          <p style={{ fontSize: "0.9rem", lineHeight: 1.45, marginBottom: "0.75rem" }}>{item.summary}</p>
          <div className="mb-3 p-2.5 border-l-2" style={{ borderColor: accent, background: "rgba(26,24,20,0.03)" }}>
            <div className="mono text-[9px] tracking-[0.25em] opacity-60 mb-1">STEAL THIS</div>
            <p style={{ fontSize: "0.8rem", lineHeight: 1.45, fontStyle: "italic" }}>{item.takeaway}</p>
          </div>
          <div className="mono text-[9px] opacity-60 mb-2">{item.category} · {item.source}</div>
        </>
      )}

      <div className="mt-auto flex items-center gap-1.5 pt-3 border-t border-black/15 flex-wrap">
        <button onClick={onPitch} className="interactive btn-press mono text-[9px] tracking-[0.2em] px-2.5 py-1.5 border-2 border-black flex items-center gap-1" style={{ background: "#1A1814", color: "#F4EFE4" }}>
          <Send size={10} />PITCH THIS
        </button>
        <button onClick={onStar} className="interactive p-1.5 border border-black/30 hover:bg-black hover:text-[#F4EFE4]"><Star size={12} fill={item.starred ? "currentColor" : "none"} /></button>
        <button onClick={onCopy} className="interactive p-1.5 border border-black/30 hover:bg-black hover:text-[#F4EFE4]">{copied ? <Check size={12} /> : <Copy size={12} />}</button>
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="interactive p-1.5 border border-black/30 hover:bg-black hover:text-[#F4EFE4]"><ExternalLink size={12} /></a>
        )}
        <button onClick={onArchive} className="interactive p-1.5 border border-black/30 hover:bg-black hover:text-[#F4EFE4] ml-auto"><Archive size={12} /></button>
        <button onClick={onRemove} className="interactive p-1.5 border border-black/30 hover:bg-red-700 hover:text-white hover:border-red-700"><Trash2 size={12} /></button>
      </div>
    </article>
  );
}

function Field({ label, value, onChange, placeholder, multiline }) {
  const Comp = multiline ? "textarea" : "input";
  return (
    <div>
      <div className="mono text-[10px] tracking-[0.25em] opacity-60 mb-1">{label.toUpperCase()}</div>
      <Comp value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={multiline ? 3 : undefined} className="w-full border-2 border-black px-3 py-2 text-sm" style={{ background: "#FAF6EF", fontFamily: "inherit", resize: "vertical" }} />
    </div>
  );
}

function ClientManager({ clients, setClients, close }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ name: "", tag: "", accent: "#1A1814", context: "", lens: "" });

  function startNew() { setDraft({ name: "", tag: "", accent: "#D4412C", context: "", lens: "" }); setEditing("new"); }
  function startEdit(c) { setDraft({ name: c.name, tag: c.tag, accent: c.accent, context: c.context, lens: c.lens }); setEditing(c.id); }
  function save() {
    if (!draft.name.trim()) return;
    if (editing === "new") {
      const id = draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) + "-" + Math.random().toString(36).slice(2, 5);
      setClients([...clients, { id, ...draft }]);
    } else {
      setClients(clients.map((c) => c.id === editing ? { ...c, ...draft } : c));
    }
    setEditing(null);
  }
  function remove(id) { if (confirm("Delete this client?")) setClients(clients.filter((c) => c.id !== id)); }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" style={{ background: "rgba(26,24,20,0.7)" }} onClick={close}>
      <div className="modal-content border-2 border-black w-full max-w-2xl" style={{ background: "#F4EFE4", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="border-b-2 border-black p-5 flex items-center justify-between sticky top-0" style={{ background: "#F4EFE4" }}>
          <div>
            <div className="mono text-[10px] tracking-[0.3em] opacity-60">YOUR BOOK OF BUSINESS</div>
            <h3 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em" }}>Clients</h3>
          </div>
          <button onClick={close} className="p-2 interactive"><X size={18} /></button>
        </div>
        <div className="p-5">
          {editing ? (
            <div className="space-y-3">
              <div className="mono text-[10px] tracking-[0.3em] opacity-60">{editing === "new" ? "NEW CLIENT" : "EDITING"}</div>
              <Field label="Client name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} placeholder="e.g. Megan's Restaurants" />
              <Field label="Category tag" value={draft.tag} onChange={(v) => setDraft({ ...draft, tag: v.toUpperCase() })} placeholder="e.g. HOSPITALITY" />
              <div>
                <div className="mono text-[10px] tracking-[0.25em] opacity-60 mb-1">BRAND COLOUR</div>
                <div className="flex items-center gap-2">
                  <input type="color" value={draft.accent} onChange={(e) => setDraft({ ...draft, accent: e.target.value })} className="w-12 h-10 border-2 border-black cursor-pointer" />
                  <input type="text" value={draft.accent} onChange={(e) => setDraft({ ...draft, accent: e.target.value })} className="flex-1 border-2 border-black px-3 py-2 text-sm mono" style={{ background: "#FAF6EF" }} />
                </div>
              </div>
              <Field label="Context — who they are, what you do for them" value={draft.context} onChange={(v) => setDraft({ ...draft, context: v })} placeholder="e.g. UK restaurant chain, brunch-focused. Year-round retainer." multiline />
              <Field label="Lens — what kinds of ideas suit them" value={draft.lens} onChange={(v) => setDraft({ ...draft, lens: v })} placeholder="e.g. Seasonal calendar moments, social-first formats…" multiline />
              <div className="flex gap-2 pt-2">
                <button onClick={save} className="interactive btn-press border-2 border-black px-4 py-2.5 mono text-[11px] tracking-[0.2em]" style={{ background: "#1A1814", color: "#F4EFE4" }}>SAVE</button>
                <button onClick={() => setEditing(null)} className="interactive btn-press mono text-[11px] tracking-[0.2em] px-4 py-2.5 opacity-60">CANCEL</button>
              </div>
            </div>
          ) : (
            <>
              <button onClick={startNew} className="interactive btn-press w-full mb-4 p-3 border-2 border-dashed border-black/50 mono text-[11px] tracking-[0.2em] flex items-center justify-center gap-2 hover:border-black">
                <Plus size={14} />ADD A CLIENT
              </button>
              <div className="space-y-2">
                {clients.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 p-3 border-2 border-black" style={{ background: "#FAF6EF" }}>
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: c.accent }} />
                    <div className="flex-1 min-w-0">
                      <div style={{ fontSize: "1rem", fontWeight: 700, letterSpacing: "-0.01em" }}>{c.name}</div>
                      <div className="mono text-[9px] tracking-[0.2em] opacity-60">{c.tag}</div>
                    </div>
                    <button onClick={() => startEdit(c)} className="interactive mono text-[10px] tracking-[0.2em] px-3 py-1.5 border border-black/40">EDIT</button>
                    <button onClick={() => remove(c.id)} className="interactive p-1.5 border border-black/40 hover:bg-red-700 hover:text-white hover:border-red-700"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SourcesManager({ studios, setStudios, publications, setPublications, close }) {
  const [tab, setTab] = useState("studios");
  const [newStudio, setNewStudio] = useState("");
  const [newPub, setNewPub] = useState("");
  const isStudios = tab === "studios";
  const currentList = isStudios ? studios : publications;
  const setList = isStudios ? setStudios : setPublications;
  const newVal = isStudios ? newStudio : newPub;
  const setNewVal = isStudios ? setNewStudio : setNewPub;
  const addFn = () => {
    const s = newVal.trim();
    if (!s || currentList.includes(s)) return;
    setList([...currentList, s]);
    setNewVal("");
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" style={{ background: "rgba(26,24,20,0.7)" }} onClick={close}>
      <div className="modal-content border-2 border-black w-full max-w-lg" style={{ background: "#F4EFE4", maxHeight: "85vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="border-b-2 border-black p-5 flex items-center justify-between">
          <div>
            <div className="mono text-[10px] tracking-[0.3em] opacity-60">WHERE IDEAS COME FROM</div>
            <h3 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.02em" }}>Inspiration sources</h3>
          </div>
          <button onClick={close} className="p-2 interactive"><X size={18} /></button>
        </div>
        <div className="flex border-b-2 border-black">
          <button onClick={() => setTab("studios")} className="flex-1 py-3 mono text-[10px] tracking-[0.2em] border-r-2 border-black interactive" style={{ background: tab === "studios" ? "#1A1814" : "transparent", color: tab === "studios" ? "#F4EFE4" : "#1A1814" }}>
            STUDIOS ({studios.length})
          </button>
          <button onClick={() => setTab("publications")} className="flex-1 py-3 mono text-[10px] tracking-[0.2em] interactive" style={{ background: tab === "publications" ? "#1A1814" : "transparent", color: tab === "publications" ? "#F4EFE4" : "#1A1814" }}>
            PUBLICATIONS ({publications.length})
          </button>
        </div>
        <div className="p-5">
          <div className="mono text-[10px] tracking-[0.25em] opacity-60 mb-3">
            {isStudios ? "SPECIFIC STUDIOS OR DESIGNERS YOU WATCH" : "PUBLICATIONS YOU READ"}
          </div>
          <div className="flex gap-2 mb-4">
            <input value={newVal} onChange={(e) => setNewVal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFn()} placeholder={isStudios ? "e.g. Pentagram, Koto…" : "e.g. It's Nice That…"} className="flex-1 border-2 border-black px-3 py-2 text-sm" style={{ background: "#FAF6EF" }} />
            <button onClick={addFn} className="interactive btn-press border-2 border-black px-4 mono text-[11px] tracking-[0.2em]" style={{ background: "#1A1814", color: "#F4EFE4" }}>ADD</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {currentList.map((s) => (
              <div key={s} className="flex items-center gap-1 border border-black/40 pl-3 pr-1 py-1" style={{ background: "#FAF6EF" }}>
                <span className="mono text-[11px]">{s}</span>
                <button onClick={() => setList(currentList.filter((x) => x !== s))} className="interactive p-1 hover:bg-red-700 hover:text-white"><X size={10} /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
