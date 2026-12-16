import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const MAK_KW_STEPS = [5, 6, 7, 8, 15, 24, 32, 40, 50, 80, 100, 120, 150, 200, 250, 400];

export function GeneratorSizingCalculator({
  currentKw,
  surface = 'white',
}: {
  currentKw?: number | null;
  surface?: 'white' | 'silver';
}) {
  const { t } = useStore();
  const [acUnits, setAcUnits] = useState(2);
  const [lightingKw, setLightingKw] = useState(3);
  const [motorKw, setMotorKw] = useState(5);
  const [headroomPct, setHeadroomPct] = useState(25);

  const runningKw = acUnits * 2.2 + lightingKw + motorKw;
  const requiredKw = runningKw * (1 + headroomPct / 100);
  const recommendedKw = MAK_KW_STEPS.find((k) => k >= requiredKw) || 400;
  const recommendedKva = Math.round((recommendedKw / 0.8) * 10) / 10;
  const estFuelLph = (recommendedKw * 0.21).toFixed(1);

  const containerClass =
    surface === 'silver'
      ? 'bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300'
      : 'bg-white border border-slate-200';

  const inputClass =
    surface === 'silver'
      ? 'w-full px-3 py-2 text-sm font-mono tabular-nums bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700'
      : 'w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700';

  return (
    <section className={`${containerClass} rounded-xl p-6 space-y-5`}>
      <div className="flex items-start justify-between gap-4 border-b border-slate-300/70 pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            {t('calc.title')}
          </h3>
          <p className="text-sm text-slate-700 mt-0.5">
            {t('calc.sub')}
          </p>
        </div>
        <Calculator className="w-5 h-5 text-blue-700 shrink-0 mt-1" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">{t('calc.acUnits')}</span>
          <input
            type="number"
            min={0}
            max={100}
            value={acUnits}
            onChange={(e) => setAcUnits(Math.max(0, Number(e.target.value)))}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">{t('calc.lightingKw')}</span>
          <input
            type="number"
            min={0}
            max={300}
            step={0.5}
            value={lightingKw}
            onChange={(e) => setLightingKw(Math.max(0, Number(e.target.value)))}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">{t('calc.motorKw')}</span>
          <input
            type="number"
            min={0}
            max={350}
            step={1}
            value={motorKw}
            onChange={(e) => setMotorKw(Math.max(0, Number(e.target.value)))}
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">{t('calc.headroom')}</span>
          <select
            value={headroomPct}
            onChange={(e) => setHeadroomPct(Number(e.target.value))}
            className={inputClass}
          >
            <option value={20}>20%</option>
            <option value={25}>25%</option>
            <option value={35}>35%</option>
          </select>
        </label>
      </div>

      <div className="bg-white/80 border border-slate-300 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-6">
          <div>
            <div className="text-xs text-slate-600">{t('calc.demand')}</div>
            <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {requiredKw.toFixed(1)} kW
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600">{t('calc.recommended')}</div>
            <div className="font-mono text-lg font-semibold text-blue-700 tabular-nums">
              {recommendedKw} kW / {recommendedKva} kVA
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600">{t('calc.fuelBurn')}</div>
            <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              ~{estFuelLph} L/hr
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {currentKw !== undefined && currentKw !== null && (
            <span
              className={`text-xs font-medium ${
                currentKw >= requiredKw ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {currentKw >= requiredKw
                ? `${currentKw} kW`
                : `${recommendedKw} kW+`}
            </span>
          )}
          <Link
            to={`/shop?division=generator&minKw=${recommendedKw}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            {t('calc.findModels')} ({recommendedKw} kW+)
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
