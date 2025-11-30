import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X, Zap, Shield, ArrowLeft } from "lucide-react";
import { useStripeUpgrade } from "@/hooks/use-stripe-upgrade";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
});

function PricingPage() {
  const { handleUpgrade, isLoading } = useStripeUpgrade();

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">

      {/* 1. HEADER */}
      <div className="bg-white px-6 pt-12 pb-16 rounded-b-[40px] shadow-sm text-center relative">
        <Link
          to="/"
          className="absolute top-8 left-6 p-2 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Upgrade your Vault</h1>
        <p className="text-slate-500">Save more money with advanced tracking.</p>
      </div>

      {/* 2. PRICING CARDS */}
      <div className="px-6 -mt-10 space-y-6 max-w-lg mx-auto">

        {/* FREE PLAN */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 relative opacity-90">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-700">Starter</h3>
            <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold">Current</span>
          </div>
          <div className="mb-6">
            <span className="text-4xl font-bold text-slate-900">$0</span>
            <span className="text-slate-400">/mo</span>
          </div>
          <ul className="space-y-3 mb-8">
            <FeatureItem text="5 Scans per month" active={true} />
            <FeatureItem text="Basic Expiry Alerts" active={true} />
            <FeatureItem text="Unlimited Storage" active={false} />
            <FeatureItem text="Warranty Concierge" active={false} />
          </ul>
          <button
            disabled
            className="w-full py-4 rounded-xl bg-slate-100 text-slate-400 font-bold cursor-not-allowed"
          >
            Active Plan
          </button>
        </div>

        {/* PRO PLAN (The Money Maker) */}
        <div className="bg-slate-900 p-1 rounded-3xl shadow-2xl shadow-emerald-200 relative transform scale-105">
          {/* Badge */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-4 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1">
            <Zap size={12} fill="currentColor" /> MOST POPULAR
          </div>

          <div className="bg-slate-900 p-6 rounded-[20px] h-full text-white relative overflow-hidden">
             {/* Background Decoration */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500 opacity-10 rounded-full blur-3xl -mr-10 -mt-10"></div>

            <div className="flex justify-between items-center mb-4 relative z-10">
              <h3 className="text-lg font-bold text-emerald-400">Pro Vault</h3>
            </div>
            <div className="mb-6 relative z-10">
              <span className="text-5xl font-bold text-white">$4.99</span>
              <span className="text-slate-400">/mo</span>
            </div>
            <ul className="space-y-3 mb-8 relative z-10">
              <FeatureItem text="Unlimited AI Scans" active={true} dark />
              <FeatureItem text="Automatic Return Alerts" active={true} dark />
              <FeatureItem text="Warranty Cloud Backup" active={true} dark />
              <FeatureItem text="Export for Taxes (CSV)" active={true} dark />
            </ul>

            <button
              onClick={handleUpgrade}
              disabled={isLoading}
              className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold transition-all active:scale-95 shadow-lg shadow-emerald-900/50 flex items-center justify-center gap-2 relative z-10 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Loading...' : 'Start 7-Day Free Trial'}
              {!isLoading && <Shield size={18} />}
            </button>
            <p className="text-center text-slate-500 text-xs mt-3">Cancel anytime.</p>
          </div>
        </div>

      </div>

      {/* 3. TRUST BADGES */}
      <div className="mt-12 text-center px-6">
        <p className="text-slate-400 text-xs uppercase tracking-widest font-bold mb-4">Secure Payments By</p>
        <div className="flex justify-center gap-4 opacity-50 grayscale">
          <span className="font-bold text-slate-600 text-lg">Stripe</span>
          <span className="font-bold text-slate-600 text-lg">VISA</span>
          <span className="font-bold text-slate-600 text-lg">MasterCard</span>
        </div>
      </div>

    </div>
  );
}

// Helper Component for the list items
function FeatureItem({ text, active, dark = false }: { text: string; active: boolean; dark?: boolean }) {
  return (
    <li className={`flex items-center gap-3 text-sm ${!active ? 'opacity-50' : ''}`}>
      <div className={`
        w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0
        ${active
          ? (dark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
          : 'bg-slate-200 text-slate-400'}
      `}>
        {active ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
      </div>
      <span className={dark ? 'text-slate-200' : 'text-slate-600'}>{text}</span>
    </li>
  );
}
