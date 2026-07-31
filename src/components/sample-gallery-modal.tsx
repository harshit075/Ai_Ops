import { useEffect, useState } from 'react';
import {
  X, AlertTriangle, Loader2, Download, Zap, Bot, Wrench, Server,
  Crown, Users, GitBranch, Sparkles, Database, ShieldAlert, ArrowRight,
  Activity,
} from 'lucide-react';
import { apiClient } from '../lib/api-client';
import { SAMPLE_FLOWS, type SampleFlow, type SampleSkillDefinition } from '../lib/sample-flows';

// ── icon map (best-effort per sample id) ─────────────────────────────────────
const FLOW_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'single-agent': Bot,
  'agent-with-tools': Wrench,
  'agent-with-mcp': Server,
  'orchestrator-sub-agents': Crown,
  'agent-swarm': Users,
  'graph-dag': GitBranch,
  'skilled-pirate-assistant': Sparkles,
  'cached-research-pipeline': Database,
  'ai-incident-response': ShieldAlert,
};

// ── per-card accent colour ────────────────────────────────────────────────────
const FLOW_ACCENT: Record<string, string> = {
  'single-agent': 'text-s1',
  'agent-with-tools': 'text-s2',
  'agent-with-mcp': 'text-s1',
  'orchestrator-sub-agents': 'text-s5',
  'agent-swarm': 'text-s5',
  'graph-dag': 'text-s2',
  'skilled-pirate-assistant': 'text-s3',
  'cached-research-pipeline': 'text-s3',
  'ai-incident-response': 'text-crit',
};

// ── tag chips shown under each card ──────────────────────────────────────────
const FLOW_TAGS: Record<string, string[]> = {
  'single-agent': ['agent', 'bedrock'],
  'agent-with-tools': ['tools', 'custom-tool'],
  'agent-with-mcp': ['mcp', 'external-tools'],
  'orchestrator-sub-agents': ['orchestrator', 'multi-agent'],
  'agent-swarm': ['swarm', 'handoffs'],
  'graph-dag': ['graph', 'dag'],
  'skilled-pirate-assistant': ['skills', 'personality'],
  'cached-research-pipeline': ['caching', 'cost-saving'],
  'ai-incident-response': ['anomaly', 'jira', 'ttd', 'rag', 'sre'],
};

interface SampleGalleryModalProps {
  onClose: () => void;
  onLoadSample: (sample: SampleFlow) => void;
}

export function SampleGalleryModal({ onClose, onLoadSample }: SampleGalleryModalProps) {
  const [availableSkills, setAvailableSkills] = useState<string[] | null>(null);
  const [importingSampleId, setImportingSampleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'basic' | 'advanced'>('all');

  useEffect(() => {
    let cancelled = false;
    apiClient
      .listSkills()
      .then(skills => { if (!cancelled) setAvailableSkills(skills.map(s => s.name)); })
      .catch(() => { if (!cancelled) setAvailableSkills([]); });
    return () => { cancelled = true; };
  }, []);

  const getMissingSkills = (sample: SampleFlow): SampleSkillDefinition[] => {
    if (!sample.requiredSkills?.length) return [];
    return sample.requiredSkills.filter(s => !(availableSkills ?? []).includes(s.name));
  };

  const handleImportAndLoad = async (sample: SampleFlow) => {
    setImportingSampleId(sample.id);
    setError(null);
    try {
      for (const skill of getMissingSkills(sample)) {
        try {
          await apiClient.importSkill({
            source_type: 'inline',
            name: skill.name,
            description: skill.description,
            instructions: skill.instructions,
          });
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          if (/409|already (exists|imported)/i.test(message)) continue;
          throw e;
        }
      }
      onLoadSample(sample);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to import required skills');
    } finally {
      setImportingSampleId(null);
    }
  };

  const handleCardClick = (sample: SampleFlow) => {
    if (getMissingSkills(sample).length > 0) return;
    onLoadSample(sample);
  };

  // Separate the featured card from the rest
  const featured = SAMPLE_FLOWS.find(s => s.id === 'ai-incident-response')!;
  const rest = SAMPLE_FLOWS.filter(s => s.id !== 'ai-incident-response');
  const filtered = rest.filter(s => activeFilter === 'all' || s.level === activeFilter);

  const renderTag = (tag: string) => (
    <span
      key={tag}
      className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border border-line text-ink-3"
    >
      {tag}
    </span>
  );

  const renderCard = (sample: SampleFlow) => {
    const missingSkills = getMissingSkills(sample);
    const requiresImport = missingSkills.length > 0;
    const importing = importingSampleId === sample.id;
    const Icon = FLOW_ICONS[sample.id] ?? Bot;
    const accent = FLOW_ACCENT[sample.id] ?? 'text-ink-2';
    const tags = FLOW_TAGS[sample.id] ?? [];

    return (
      <div
        key={sample.id}
        onClick={() => !requiresImport && handleCardClick(sample)}
        className={`lp-panel group flex flex-col gap-2 p-3 transition-all duration-150 ${
          requiresImport
            ? 'opacity-90'
            : 'cursor-pointer hover:border-line2 hover:shadow-[0_0_0_1px_var(--line-2)] hover:-translate-y-px'
        }`}
      >
        {/* header row */}
        <div className="flex items-start gap-2.5">
          <div className="w-7 h-7 flex items-center justify-center border border-line bg-panel-2 flex-shrink-0">
            <Icon className={`w-3.5 h-3.5 ${accent}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[12px] font-semibold text-ink leading-tight">{sample.name}</span>
              <span
                className={`font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 border flex-shrink-0 ${
                  sample.level === 'advanced'
                    ? 'border-amber/40 text-amber'
                    : 'border-line text-ink-3'
                }`}
              >
                {sample.level}
              </span>
              {sample.graphMode && (
                <span className="font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 border border-s1/30 text-s1 flex-shrink-0">
                  graph
                </span>
              )}
            </div>
          </div>
        </div>

        {/* description */}
        <p className="font-mono text-[10px] text-ink-3 leading-relaxed line-clamp-2">
          {sample.description}
        </p>

        {/* stats + tags */}
        <div className="flex items-center gap-2 flex-wrap mt-auto">
          <span className="font-mono text-[9px] text-ink-3">
            {sample.nodes.length}N · {sample.edges.length}E
          </span>
          <span className="w-px h-3 bg-line" />
          <div className="flex gap-1 flex-wrap">{tags.slice(0, 3).map(renderTag)}</div>
        </div>

        {/* skill import warning */}
        {requiresImport && (
          <div className="mt-1 pt-2 border-t border-line flex items-center gap-2">
            <AlertTriangle className="w-3 h-3 text-warn flex-shrink-0" />
            <span className="font-mono text-[9.5px] text-warn flex-1 truncate">
              Requires: {missingSkills.map(s => s.name).join(', ')}
            </span>
            <button
              onClick={e => { e.stopPropagation(); handleImportAndLoad(sample); }}
              disabled={importing}
              className="lp-btn sm flex-shrink-0"
            >
              {importing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
              Import &amp; Load
            </button>
          </div>
        )}
      </div>
    );
  };

  // ── Featured card renderer ─────────────────────────────────────────────────
  const renderFeatured = (sample: SampleFlow) => {
    const missingSkills = getMissingSkills(sample);
    const requiresImport = missingSkills.length > 0;
    const importing = importingSampleId === sample.id;
    const tags = FLOW_TAGS[sample.id] ?? [];

    return (
      <div
        onClick={() => !requiresImport && handleCardClick(sample)}
        className={`relative lp-panel brk overflow-hidden transition-all duration-150 ${
          requiresImport ? 'opacity-90' : 'cursor-pointer hover:shadow-[0_0_0_1px_var(--amber)] hover:-translate-y-px'
        }`}
      >
        {/* amber glow strip */}
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-crit/70 to-transparent" />

        <div className="p-4">
          {/* header */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 flex items-center justify-center border border-crit/40 bg-crit/10 flex-shrink-0">
              <ShieldAlert className="w-5 h-5 text-crit" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="lp-kicker text-[9px]">// FEATURED</span>
                <span className="font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 border border-amber/40 text-amber">
                  advanced
                </span>
                <span className="font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 border border-s1/30 text-s1">
                  graph
                </span>
              </div>
              <h3 className="text-[15px] font-bold text-ink mt-1 tracking-tight">{sample.name}</h3>
            </div>
          </div>

          {/* description */}
          <p className="font-mono text-[10.5px] text-ink-2 mt-3 leading-relaxed">
            {sample.description}
          </p>

          {/* pipeline visualization */}
          <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { label: 'Telemetry', icon: Activity, color: 'text-s1' },
              { label: 'Anomaly Detect', icon: Zap, color: 'text-warn' },
              { label: 'Trace Correlate', icon: GitBranch, color: 'text-s2' },
              { label: 'Synthesizer', icon: Bot, color: 'text-s5' },
              { label: 'Jira + TTD', icon: Wrench, color: 'text-amber' },
            ].map((step, i, arr) => (
              <div key={step.label} className="flex items-center gap-1.5 flex-shrink-0">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-7 h-7 border border-line bg-panel-2 flex items-center justify-center">
                    <step.icon className={`w-3 h-3 ${step.color}`} />
                  </div>
                  <span className="font-mono text-[8px] text-ink-3 text-center leading-tight w-14 truncate">
                    {step.label}
                  </span>
                </div>
                {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-ink-3 flex-shrink-0 mb-3" />}
              </div>
            ))}
          </div>

          {/* stats + tags + action */}
          <div className="mt-3 flex items-center gap-3 flex-wrap">
            <div className="flex gap-2">
              <span className="font-mono text-[9.5px] text-ink-3">
                {sample.nodes.length} nodes · {sample.edges.length} edges
              </span>
            </div>
            <div className="flex gap-1 flex-wrap">
              {tags.map(renderTag)}
            </div>
            <div className="ml-auto flex items-center gap-2">
              {requiresImport ? (
                <button
                  onClick={e => { e.stopPropagation(); handleImportAndLoad(sample); }}
                  disabled={importing}
                  className="lp-btn sm"
                >
                  {importing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                  Import &amp; Load
                </button>
              ) : (
                <button
                  onClick={() => handleCardClick(sample)}
                  className="lp-btn sm primary"
                >
                  <ArrowRight className="w-3 h-3" />
                  Load on Canvas
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const basicSamples = filtered.filter(s => s.level === 'basic');
  const advancedSamples = filtered.filter(s => s.level === 'advanced');

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="lp-panel brk lp-rise w-full max-w-4xl max-h-[90vh] flex flex-col">

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="lp-phead flex-shrink-0">
          <div className="w-7 h-7 flex items-center justify-center border border-amber/40 bg-amber-soft">
            <Sparkles className="w-3.5 h-3.5 text-amber" />
          </div>
          <div>
            <h2 className="lp-ptitle">Sample Gallery</h2>
            <div className="lp-sub mt-0.5">preset agent flows · murf ai agents studio</div>
          </div>

          {/* filter tabs */}
          <div className="ml-auto flex items-center gap-1 mr-3">
            {(['all', 'basic', 'advanced'] as const).map(f => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`font-mono text-[9.5px] uppercase tracking-wider px-2.5 py-1 border transition-all ${
                  activeFilter === f
                    ? 'border-amber/50 text-amber bg-amber-soft'
                    : 'border-line text-ink-3 hover:border-line2 hover:text-ink-2'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button onClick={onClose} className="text-ink-3 hover:text-ink transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Body ────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">

          {/* error banner */}
          {error && (
            <div className="p-3 bg-crit/10 border border-crit/40 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-crit flex-shrink-0 mt-0.5" />
              <p className="text-sm text-crit break-all">{error}</p>
            </div>
          )}

          {/* ── Featured: AI Incident Response ────────────────────────── */}
          {(activeFilter === 'all' || activeFilter === 'advanced') && featured && (
            <div>
              {renderFeatured(featured)}
            </div>
          )}

          {/* ── Basic flows ───────────────────────────────────────────── */}
          {basicSamples.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <label className="lp-label !mb-0">Basic</label>
                <span className="font-mono text-[9px] text-ink-3">
                  {basicSamples.length} flows
                </span>
                <div className="flex-1 h-px bg-line" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {basicSamples.map(renderCard)}
              </div>
            </div>
          )}

          {/* ── Advanced flows (excl featured) ────────────────────────── */}
          {advancedSamples.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <label className="lp-label !mb-0 !text-amber">Advanced</label>
                <span className="font-mono text-[9px] text-ink-3">
                  {advancedSamples.length} flows
                </span>
                <div className="flex-1 h-px bg-amber/20" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {advancedSamples.map(renderCard)}
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────── */}
        <div className="flex-shrink-0 px-4 py-2.5 border-t border-line bg-panel-2 flex items-center justify-between">
          <span className="font-mono text-[9.5px] text-ink-3">
            {SAMPLE_FLOWS.length} samples · click a card to load onto canvas
          </span>
          <button onClick={onClose} className="lp-btn sm">
            <X className="w-3 h-3" />
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
