import { useMemo, useState } from 'react';
import {
  Box,
  Check,
  Download,
  ExternalLink,
  Layers,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  ACQUIRED_3D_ASSETS,
  ASSET_ECOSYSTEM_STATUS,
  loadStorefrontConfigs,
  saveStorefrontConfig,
  type StorefrontConfig,
} from '../data/assetCatalog';
import type { RetailSpaceUnit } from '../types';

interface AssetCatalogPanelProps {
  spaces: RetailSpaceUnit[];
}

const ARCH_STYLES: StorefrontConfig['archStyle'][] = [
  'Travertine Colonnade',
  'Bronze Pavilion',
  'Glass Gallery',
];

const ACCENT_SWATCHES = ['#D9B471', '#00B7B3', '#10409C', '#6B1D2B', '#0F6B53', '#C99C4A'];

export function AssetCatalogPanel({ spaces }: AssetCatalogPanelProps) {
  const [catFilter, setCatFilter] = useState<string>('all');
  const [selectedCode, setSelectedCode] = useState<string>(
    spaces.find((s) => s.unitCode === 'DIST-C')?.unitCode || spaces[0]?.unitCode || 'DIST-C',
  );
  const [configs, setConfigs] = useState<Record<string, StorefrontConfig>>(() =>
    loadStorefrontConfigs(),
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeConfig: StorefrontConfig = useMemo(() => {
    const existing = configs[selectedCode];
    if (existing) return existing;
    return {
      unitCode: selectedCode,
      archStyle: 'Travertine Colonnade',
      accentColor: '#D9B471',
      headline: `${selectedCode} Flagship Atelier`,
      externalUrl: '',
      enabledAssets: [
        'sofa_02',
        'modern_coffee_table_01',
        'wooden_display_shelves_01',
        'brass_vase_01',
        'potted_plant_04',
      ],
      updatedAt: new Date().toISOString(),
    };
  }, [configs, selectedCode]);

  const [draft, setDraft] = useState<StorefrontConfig>(activeConfig);

  const handleSelectUnit = (code: string) => {
    setSelectedCode(code);
    const existing = configs[code];
    setDraft(
      existing || {
        unitCode: code,
        archStyle: 'Travertine Colonnade',
        accentColor: '#D9B471',
        headline: `${code} Flagship Atelier`,
        externalUrl: '',
        enabledAssets: [
          'sofa_02',
          'modern_coffee_table_01',
          'wooden_display_shelves_01',
          'brass_vase_01',
          'potted_plant_04',
        ],
        updatedAt: new Date().toISOString(),
      },
    );
    setSavedNotice(null);
  };

  const toggleAsset = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      enabledAssets: prev.enabledAssets.includes(id)
        ? prev.enabledAssets.filter((a) => a !== id)
        : [...prev.enabledAssets, id],
    }));
  };

  const handleSave = () => {
    const updated: StorefrontConfig = {
      ...draft,
      unitCode: selectedCode,
      updatedAt: new Date().toISOString(),
    };
    saveStorefrontConfig(updated);
    setConfigs((prev) => ({ ...prev, [selectedCode]: updated }));
    setSavedNotice(`Saved ${selectedCode} configuration`);
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  const filteredAssets = useMemo(
    () =>
      catFilter === 'all'
        ? ACQUIRED_3D_ASSETS
        : ACQUIRED_3D_ASSETS.filter((a) => a.category === catFilter),
    [catFilter],
  );

  const handleDownloadConfigs = () => {
    const data = JSON.stringify(loadStorefrontConfigs(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dcs_storefront_configs.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Saved storefront configs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C19644]/40 bg-[#FCFAF4] px-4 py-3">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#765211]">
            Storefront Configs
          </div>
          <div className="text-xs text-[#5C4D3A]">
            Download the storefront configurations saved in this browser.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadConfigs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-1.5 text-[11px] font-medium text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Configs JSON</span>
          </button>
        </div>
      </div>

      {/* Ecosystem Connectivity Status (Honest Probe Results) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {ASSET_ECOSYSTEM_STATUS.map((src) => (
          <div
            key={src.id}
            className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#352B20]">{src.name}</div>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                  src.status === 'connected'
                    ? 'bg-[#F3E9D3]/25 text-[#17635E] border border-[#A17127]/30'
                    : 'bg-[#D9B471]/20 text-[#765211] border border-[#C19644]/40'
                }`}
              >
                {src.status === 'connected' ? 'Connected' : 'OAuth Required'}
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#5C4D3A]">{src.detail}</p>
            <a
              href={src.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-[#17635E] hover:underline"
            >
              <span>{src.url.replace(/^https?:\/\//, '')}</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Merchant Storefront Builder */}
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#765211]">
                <Sparkles className="h-3 w-3" />
                <span>Modular Storefront Builder</span>
              </div>
              <h2 className="mt-1 text-base font-bold text-[#352B20]">
                Digital Bricks Studio · Merchant Config
              </h2>
            </div>
            <select
              value={selectedCode}
              onChange={(e) => handleSelectUnit(e.target.value)}
              aria-label="Select District Unit"
              className="rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-2.5 py-1.5 font-mono text-xs text-[#352B20]"
            >
              {spaces.slice(0, 26).map((u) => (
                <option key={u.unitCode} value={u.unitCode}>
                  {u.unitCode}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                Storefront Architectural Style
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {ARCH_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, archStyle: style }))}
                    className={`rounded-md border px-2 py-1.5 text-[10px] font-medium transition-colors ${
                      draft.archStyle === style
                        ? 'border-[#C19644] bg-[#D9B471]/20 text-[#352B20]'
                        : 'border-[#DDCDAA] bg-[#FFFEFA] text-[#5C4D3A] hover:text-[#352B20]'
                    }`}
                  >
                    {style.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                Material Accent Finish
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, accentColor: hex }))}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select accent ${hex}`}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      draft.accentColor === hex
                        ? 'scale-110 border-[#DDCDAA]'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
                <span className="ml-1 font-mono text-[10px] text-[#5C4D3A]">
                  {draft.accentColor}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                Merchant Signage Headline
              </label>
              <input
                type="text"
                value={draft.headline}
                onChange={(e) => setDraft((p) => ({ ...p, headline: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                External Website / Checkout Link
              </label>
              <input
                type="url"
                placeholder="https://merchant.example.com"
                value={draft.externalUrl}
                onChange={(e) => setDraft((p) => ({ ...p, externalUrl: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] placeholder:text-[#7A6A54] focus:border-[#C19644] focus:outline-none"
              />
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">
                Active 3D Interior Assets ({draft.enabledAssets.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ACQUIRED_3D_ASSETS.filter(
                  (a) => a.category === 'furniture' || a.category === 'retail' || a.category === 'vegetation',
                ).map((asset) => {
                  const enabled = draft.enabledAssets.includes(asset.id);
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => toggleAsset(asset.id)}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition-colors ${
                        enabled
                          ? 'border-[#A17127]/60 bg-[#FAF5EA] text-[#17635E]'
                          : 'border-[#DDCDAA] bg-[#FFFEFA] text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      {enabled && <Check className="h-2.5 w-2.5" />}
                      <span>{asset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#e8c682]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Storefront Spec</span>
            </button>
            {savedNotice && (
              <span className="font-mono text-[10px] text-[#17635E]">{savedNotice}</span>
            )}
          </div>
        </div>

        {/* Right: Acquired CC0/MIT 3D Asset Repository Manifest */}
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#17635E]">
                <Layers className="h-3 w-3" />
                <span>/public/assets/3d/manifest.json</span>
              </div>
              <h2 className="mt-1 text-base font-bold text-[#352B20]">
                Acquired 3D Asset Library ({ACQUIRED_3D_ASSETS.length} Assets)
              </h2>
            </div>
            <div className="flex flex-wrap gap-1">
              {['all', 'furniture', 'retail', 'vehicles', 'vegetation', 'lighting', 'characters'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`rounded px-2 py-1 font-mono text-[10px] uppercase ${
                    catFilter === c
                      ? 'bg-[#F1D18A] text-[#352B20] font-semibold'
                      : 'bg-[#FFFEFA] text-[#5C4D3A] hover:text-[#352B20]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2">
            {filteredAssets.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Box className="mt-0.5 h-4 w-4 shrink-0 text-[#765211]" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[#352B20]">
                      {a.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#5C4D3A]">
                      {a.source} · {a.license} · {a.intendedApplication}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono text-[10px]">
                  <div className="uppercase text-[#17635E]">{a.format}</div>
                  <div className="text-[#5C4D3A]">
                    {(a.sizeBytes / 1024).toFixed(0)} KB
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
