import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Cpu,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { GROWTH_TECHNOLOGIES } from '../data/sioNetwork';
import type {
  GeminiMatchPromptResponse,
  GrowthTechnologyItem,
  OpportunityCategory,
  RetailClientSio,
} from '../types';

interface GrowthTechViewProps {
  sios: RetailClientSio[];
  activeSioId: string;
  onSelectActiveSio: (sioId: string) => void;
  onLaunchMatchedSession: (
    initiatorId: string,
    responderSioCode: string,
    category: OpportunityCategory,
  ) => void;
}

const PRESET_PROMPTS = [
  'Match my Digital Commerce Square parcel with institutional Private Wealth, Investment Banking & Sovereign Clienteling desks across the 26 Global Districts.',
  'Design a cross-district luxury trunk-show and Global Currency & Exchange House settlement calendar across Districts A–Z.',
  'Identify multi-currency FX liquidity rails, AR haute-couture salons & spatial traffic intelligence tailored for 10M sq. ft. Digital Commerce Square flagships.',
];

export function GrowthTechView({
  sios,
  activeSioId,
  onSelectActiveSio,
  onLaunchMatchedSession,
}: GrowthTechViewProps) {
  const activeSio = sios.find((s) => s.id === activeSioId) || sios[0];
  const [promptInput, setPromptInput] = useState(PRESET_PROMPTS[0]);
  const [selectedTechFocus, setSelectedTechFocus] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<GeminiMatchPromptResponse | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  if (!activeSio) return null;

  const safeApprovedFacts = activeSio.genome.filter(
    (f) => f.level === 'L1' || f.level === 'L2',
  );

  const runPromptEngine = async (customPrompt?: string, techFocus?: string) => {
    const finalPrompt = (customPrompt ?? promptInput).trim();
    if (!finalPrompt) return;

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const candidates = sios
        .filter((s) => s.id !== activeSio.id && s.status === 'active')
        .map((s) => ({
          sioCode: s.sioCode,
          companyName: s.companyName,
          state: s.stateCode,
          retailUnitCode: s.retailUnitCode,
          capabilities: s.capabilities,
          seeking: s.seekingCapabilities,
          interestedIn: s.interestedIn,
        }));

      const res = await fetch(`${import.meta.env.BASE_URL}api/sio/match-prompt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientSioCode: activeSio.sioCode,
          companyName: activeSio.companyName,
          retailBaySummary: `Digital Commerce Square ${activeSio.retailUnitCode} (${activeSio.retailSqFt.toLocaleString('en-US')} sq. ft.), Seat ${activeSio.seatCode}`,
          approvedGenomeFacts: safeApprovedFacts.map((f) => ({
            key: f.key,
            level: f.level,
            value: f.value,
          })),
          prompt: finalPrompt,
          techFocus: techFocus ?? selectedTechFocus,
          candidates,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data?.error || `Request failed with status ${res.status}`);
        return;
      }

      setResult(data as GeminiMatchPromptResponse);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Network error calling SIO prompting service.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTechPrompt = (tech: GrowthTechnologyItem) => {
    const crafted = `Evaluate deploying "${tech.name}" (${tech.tier}) for ${activeSio.companyName} in ${activeSio.retailUnitCode}, match verified SIP flagship, wealth & exchange partners, and prepare a non-binding SIO introduction.`;
    setSelectedTechFocus(tech.name);
    setPromptInput(crafted);
    void runPromptEngine(crafted, tech.name);
  };

  const handleCopyDraft = async () => {
    if (!result?.nonBindingSioOutreachDraft) return;
    try {
      await navigator.clipboard.writeText(result.nonBindingSioOutreachDraft);
      setCopiedDraft(true);
      window.setTimeout(() => setCopiedDraft(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#765211]">
            AI-Assisted Business Matching &amp; Institutional Stack
          </div>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#352B20]">
            SIO Growth Prompting &amp; Institutional Tech
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[#5C4D3A]">
            Prompt your District SIO using only approved L1/L2 Genome facts to uncover luxury, investment banking &amp; global exchange partnerships, draft D-2 introductions, and deploy enterprise spatial &amp; FX technologies.
          </p>
        </div>

        <div className="shrink-0">
          <label
            htmlFor="growth-sio-select"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[#7A6A54]"
          >
            Prompting As Assigned SIO
          </label>
          <select
            id="growth-sio-select"
            value={activeSio.id}
            onChange={(e) => {
              onSelectActiveSio(e.target.value);
              setResult(null);
            }}
            className="mt-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
          >
            {sios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.companyName} · {s.sioCode}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Prompting Console */}
      <section className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDCDAA] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#765211]" />
            <h2 className="font-editorial text-sm font-semibold text-[#352B20]">
              Digital Commerce Square Matching Studio ({activeSio.sioCode})
            </h2>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#17635E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              Privacy firewall: sharing {safeApprovedFacts.length} L1/L2 facts only (L0/L3/L4 withheld)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPromptInput(preset)}
              className="rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-1.5 text-left text-[11px] text-[#5C4D3A] transition-colors hover:border-[#C19644]/45 hover:text-[#352B20]"
            >
              {preset.slice(0, 68)}...
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <textarea
            rows={3}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Describe the luxury partnership, private banking co-investment, FX desk, or enterprise technology outcome you want your SIO to pursue..."
            className="w-full rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-3.5 text-xs leading-relaxed text-[#352B20] placeholder:text-[#7A6A54] focus:border-[#C19644] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#7A6A54]">
              Outputs remain advisory until approved by {activeSio.ceoName}.
            </span>

            <button
              type="button"
              disabled={isGenerating || !promptInput.trim()}
              onClick={() => void runPromptEngine()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#FFD875] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Prompting SIO Network...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Run Business Matching Prompt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#FF8A7A]/40 bg-[#FF8A7A]/10 p-4 text-xs text-[#A8341C]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">Unable to complete SIO prompt</div>
              <p className="mt-0.5 text-[#352B20]">{errorMessage}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-4 border-t border-[#DDCDAA] pt-4">
            <div className="rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                SIO Executive Growth Brief
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#352B20]">
                {result.executiveBrief}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-4 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                  Matched SIP Network Peers
                </div>
                {result.topPartnerMatches.map((match, idx) => (
                  <div
                    key={idx}
                    className="border-t border-[#DDCDAA] pt-2.5 first:border-t-0 first:pt-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-[#765211]">
                          {match.sioCode}
                        </span>{' '}
                        <span className="text-xs font-semibold text-[#352B20]">
                          {match.companyName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchMatchedSession(
                            activeSio.id,
                            match.sioCode,
                            'technology_collaboration',
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#765211] hover:text-[#765211]"
                      >
                        <span>Open Session</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5C4D3A]">{match.synergySummary}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-4 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                  Recommended Growth Technologies
                </div>
                {result.recommendedTechnologies.map((tech, idx) => (
                  <div
                    key={idx}
                    className="border-t border-[#DDCDAA] pt-2.5 first:border-t-0 first:pt-0"
                  >
                    <div className="text-xs font-semibold text-[#352B20]">
                      {tech.techName}{' '}
                      <span className="font-normal text-[#7A6A54]">· {tech.category}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#5C4D3A]">{tech.businessImpact}</p>
                    <p className="mt-0.5 text-[10px] text-[#7A6A54]">
                      Next: {tech.implementationStep}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-4 lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                    D-2 Non-Binding SIO Introduction Draft
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="inline-flex items-center gap-1 text-[11px] text-[#5C4D3A] hover:text-[#352B20]"
                  >
                    {copiedDraft ? (
                      <>
                        <Check className="h-3 w-3 text-[#17635E]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Draft</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#352B20]">
                  {result.nonBindingSioOutreachDraft}
                </p>
              </div>

              <div className="rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-4 lg:col-span-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                  CEO Human-Approval Checklist
                </div>
                <ul className="mt-2 space-y-1.5 text-[11px] text-[#5C4D3A]">
                  {result.humanApprovalChecklist.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-[#765211]">0{idx + 1}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Higher-Level Showroom & Retail Technologies Catalog */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-base font-semibold text-[#352B20]">
              Flagship, Private Wealth &amp; Exchange Growth Technologies
            </h2>
            <p className="text-xs text-[#5C4D3A]">
              Deploy enterprise retail, capital-markets &amp; global exchange infrastructure across Districts A–Z.
            </p>
          </div>
          <Cpu className="h-4 w-4 text-[#765211]" />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {GROWTH_TECHNOLOGIES.map((tech) => (
            <article
              key={tech.id}
              className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[#17635E]">{tech.tier}</span>
                  <span className="text-[#7A6A54]">{tech.providerNetworkTag}</span>
                </div>
                <h3 className="mt-2 font-display text-sm font-semibold text-[#352B20]">
                  {tech.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5C4D3A]">
                  {tech.summary}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#DDCDAA] pt-3.5">
                <div className="text-[11px] text-[#17635E]">{tech.metricsImpact}</div>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleTechPrompt(tech)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs font-medium text-[#352B20] transition-colors hover:border-[#C19644]/60 hover:text-[#765211] disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#765211]" />
                  <span>Prompt My SIO to Deploy</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
