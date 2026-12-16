import { useState } from 'react';
import { Scissors, SlidersHorizontal, X } from 'lucide-react';
import { RETAIL_ZONES } from '../data/retailSpaces';
import type { RetailCategory, RetailSpaceUnit, RetailZone, SpaceStatus } from '../types';
import { formatCurrency, formatSqFt, getMonthlyRent } from '../utils/format';

const CATEGORIES: RetailCategory[] = [
  'Luxury Flagship & Haute Couture',
  'Private Wealth & Investment Banking',
  'Global Currency & Exchange House',
  'High-Jewelry & Horology Salon',
  'Institutional Family Office & Club',
  'Fine Dining & Sky Observation Lounge',
];

const STATUSES: SpaceStatus[] = ['Offered', 'Organizing', 'Reserved', 'Leased'];

interface SubdivideModalProps {
  unit: RetailSpaceUnit;
  onClose: () => void;
  onConfirmSubdivide: (
    unitId: string,
    suiteASqFt: number,
    suiteAStatus: SpaceStatus,
    suiteBStatus: SpaceStatus,
  ) => void;
}

export function SubdivideSpaceModal({
  unit,
  onClose,
  onConfirmSubdivide,
}: SubdivideModalProps) {
  const minSuite = Math.min(10000, Math.max(1000, Math.floor(unit.sqFt / 4)));
  const maxSuite = unit.sqFt - minSuite;
  const defaultSplit = Math.round(unit.sqFt / 2 / 500) * 500;
  const [suiteASqFt, setSuiteASqFt] = useState<number>(
    Math.max(minSuite, Math.min(maxSuite, defaultSplit)),
  );
  const [suiteAStatus, setSuiteAStatus] = useState<SpaceStatus>('Offered');
  const [suiteBStatus, setSuiteBStatus] = useState<SpaceStatus>(
    unit.status === 'Leased' ? 'Leased' : 'Organizing',
  );

  const suiteBSqFt = unit.sqFt - suiteASqFt;
  const suiteAMonthly = getMonthlyRent(suiteASqFt, unit.askingRatePerSqFtYr);
  const suiteBMonthly = getMonthlyRent(suiteBSqFt, unit.askingRatePerSqFtYr);

  const handleNumberChange = (value: number) => {
    if (Number.isNaN(value)) return;
    const clamped = Math.max(minSuite, Math.min(maxSuite, value));
    setSuiteASqFt(clamped);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subdivide-title"
        className="w-full max-w-xl rounded-2xl border border-[#F5C451]/40 bg-[#0A1124] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2B4D] px-6 py-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5C451]">
              <Scissors className="h-3.5 w-3.5" />
              <span>Subdivide District Lot (Retail, Banking &amp; Exchange)</span>
            </div>
            <h2 id="subdivide-title" className="mt-1 font-editorial text-lg font-semibold text-[#F4F6FB]">
              {unit.unitCode} · {unit.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#94A3C4] hover:bg-[#0E1730] hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between rounded-xl border border-[#1E2B4D] bg-[#050914] px-4 py-3 text-xs">
            <span className="text-[#94A3C4]">Parent District Floor Area (Conserved Total)</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F4F6FB]">
              {formatSqFt(unit.sqFt)}
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="split-range" className="font-medium text-[#F4F6FB]">
                Partition Ratio
              </label>
              <span className="font-mono tabular-nums text-[#94A3C4]">
                {Math.round((suiteASqFt / unit.sqFt) * 100)}% /{' '}
                {Math.round((suiteBSqFt / unit.sqFt) * 100)}%
              </span>
            </div>
            <input
              id="split-range"
              type="range"
              min={minSuite}
              max={maxSuite}
              step={500}
              value={suiteASqFt}
              onChange={(e) => handleNumberChange(Number(e.target.value))}
              className="mt-3 w-full accent-[#F5C451]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Suite A */}
            <div className="rounded-xl border border-[#1E2B4D] bg-[#050914] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#F5C451]">
                  {unit.unitCode}-A
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#6C7C9E]">
                  ~{Math.round(unit.frontageFt * (suiteASqFt / unit.sqFt))} ft frontage
                </span>
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3C4]">Suite A Sq. Ft.</label>
                <input
                  type="number"
                  min={minSuite}
                  max={maxSuite}
                  step={500}
                  value={suiteASqFt}
                  onChange={(e) => handleNumberChange(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#0A1124] px-3 py-1.5 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3C4]">Initial Status</label>
                <select
                  value={suiteAStatus}
                  onChange={(e) => setSuiteAStatus(e.target.value as SpaceStatus)}
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#0A1124] px-2.5 py-1.5 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="border-t border-[#1E2B4D] pt-2 text-xs">
                <span className="text-[#6C7C9E]">Monthly Ask: </span>
                <span className="font-mono font-semibold tabular-nums text-[#F4F6FB]">
                  {formatCurrency(suiteAMonthly)}
                </span>
              </div>
            </div>

            {/* Suite B */}
            <div className="rounded-xl border border-[#1E2B4D] bg-[#050914] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#62C8FF]">
                  {unit.unitCode}-B
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#6C7C9E]">
                  ~{Math.max(10, unit.frontageFt - Math.round(unit.frontageFt * (suiteASqFt / unit.sqFt)))} ft frontage
                </span>
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3C4]">Suite B Sq. Ft.</label>
                <input
                  type="number"
                  min={minSuite}
                  max={maxSuite}
                  step={500}
                  value={suiteBSqFt}
                  onChange={(e) => handleNumberChange(unit.sqFt - Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#0A1124] px-3 py-1.5 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3C4]">Initial Status</label>
                <select
                  value={suiteBStatus}
                  onChange={(e) => setSuiteBStatus(e.target.value as SpaceStatus)}
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#0A1124] px-2.5 py-1.5 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="border-t border-[#1E2B4D] pt-2 text-xs">
                <span className="text-[#6C7C9E]">Monthly Ask: </span>
                <span className="font-mono font-semibold tabular-nums text-[#F4F6FB]">
                  {formatCurrency(suiteBMonthly)}
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#6C7C9E]">
            Exact floorplate conservation: {formatSqFt(suiteASqFt)} + {formatSqFt(suiteBSqFt)} ={' '}
            <span className="font-mono text-[#F4F6FB]">{formatSqFt(unit.sqFt)}</span>. Total Digital Commerce Square portfolio square footage remains unchanged.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#1E2B4D] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#304372] bg-[#050914] px-4 py-2 text-xs font-medium text-[#94A3C4] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirmSubdivide(unit.id, suiteASqFt, suiteAStatus, suiteBStatus)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#050914] hover:bg-[#FFD875]"
          >
            <Scissors className="h-3.5 w-3.5" />
            <span>Confirm Subdivision</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface EditSpaceModalProps {
  unit: RetailSpaceUnit;
  onClose: () => void;
  onSaveSpace: (updated: RetailSpaceUnit) => void;
}

export function EditSpaceModal({ unit, onClose, onSaveSpace }: EditSpaceModalProps) {
  const [title, setTitle] = useState(unit.title);
  const [zone, setZone] = useState<RetailZone>(unit.zone);
  const [retailCategory, setRetailCategory] = useState<RetailCategory>(unit.retailCategory);
  const [sqFt, setSqFt] = useState(unit.sqFt);
  const [frontageFt, setFrontageFt] = useState(unit.frontageFt);
  const [askingRatePerSqFtYr, setAskingRatePerSqFtYr] = useState(unit.askingRatePerSqFtYr);
  const [minTermMonths, setMinTermMonths] = useState(unit.minTermMonths);
  const [status, setStatus] = useState<SpaceStatus>(unit.status);
  const [sioMandateNote, setSioMandateNote] = useState(unit.sioMandateNote);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSpace({
      ...unit,
      title: title.trim() || unit.title,
      zone,
      retailCategory,
      sqFt: Math.max(1000, sqFt),
      frontageFt: Math.max(10, frontageFt),
      askingRatePerSqFtYr: Math.max(40, askingRatePerSqFtYr),
      minTermMonths: Math.max(1, minTermMonths),
      status,
      sioMandateNote: sioMandateNote.trim() || unit.sioMandateNote,
      updatedAt: '2026-12-14',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-space-title"
        className="w-full max-w-2xl rounded-2xl border border-[#F5C451]/40 bg-[#0A1124] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2B4D] px-6 py-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5C451]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Edit District Lot · {unit.unitCode}</span>
            </div>
            <h2 id="edit-space-title" className="mt-1 font-editorial text-lg font-semibold text-[#F4F6FB]">
              Configure Retail, Banking &amp; Exchange Terms
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#94A3C4] hover:bg-[#0E1730] hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid max-h-[70vh] grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#94A3C4]">District / Podium Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Corridor Segment</label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value as RetailZone)}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            >
              {RETAIL_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Allocation Category</label>
            <select
              value={retailCategory}
              onChange={(e) => setRetailCategory(e.target.value as RetailCategory)}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Floor Area (sq. ft.)</label>
            <input
              type="number"
              min={1000}
              step={500}
              required
              value={sqFt}
              onChange={(e) => setSqFt(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Asking Rate ($/sq.ft./yr)</label>
            <input
              type="number"
              min={40}
              step={5}
              required
              value={askingRatePerSqFtYr}
              onChange={(e) => setAskingRatePerSqFtYr(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Frontage (linear ft)</label>
            <input
              type="number"
              min={10}
              required
              value={frontageFt}
              onChange={(e) => setFrontageFt(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Listing Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SpaceStatus)}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3C4]">Minimum Term (months)</label>
            <input
              type="number"
              min={1}
              max={120}
              required
              value={minTermMonths}
              onChange={(e) => setMinTermMonths(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div className="flex items-end rounded-lg border border-[#1E2B4D] bg-[#050914] px-3 py-2">
            <div>
              <div className="text-[11px] text-[#6C7C9E]">Calculated Monthly Rental Ask</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#F5C451]">
                {formatCurrency(getMonthlyRent(sqFt || 0, askingRatePerSqFtYr || 0))}/mo
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#94A3C4]">
              SIO &amp; Host Allocation Note
            </label>
            <textarea
              rows={2}
              value={sioMandateNote}
              onChange={(e) => setSioMandateNote(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#1E2B4D] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#304372] bg-[#050914] px-4 py-2 text-xs font-medium text-[#94A3C4] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#050914] hover:bg-[#FFD875]"
          >
            Save Lot Changes
          </button>
        </div>
      </form>
    </div>
  );
}
