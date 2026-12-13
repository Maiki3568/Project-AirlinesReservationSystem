import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { adminApi } from '../../services/adminApi';
import { AirlinePolicy, CancellationPolicy, PricingRule, Promotion } from '../../types';

export const AdminPoliciesPage: React.FC = () => {
  const [pricingRules, setPricingRules] = useState<PricingRule[]>([]);
  const [cancelPolicies, setCancelPolicies] = useState<CancellationPolicy[]>([]);
  const [airlinePolicies, setAirlinePolicies] = useState<AirlinePolicy[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  const [newRule, setNewRule] = useState({ minDaysBefore: 0, maxDaysBefore: 7, priceMultiplier: 1.5 });
  const [newCancel, setNewCancel] = useState({ minDaysBefore: 0, maxDaysBefore: 6, refundPercent: 0, description: '' });
  const [newPromo, setNewPromo] = useState({ description: '', discountPercent: 10, startDate: '', endDate: '' });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [pr, cp, ap, pm] = await Promise.all([
        adminApi.getPricingRules(),
        adminApi.getCancellationPolicies(),
        adminApi.getAirlinePolicies(),
        adminApi.getPromotions(),
      ]);
      setPricingRules(pr);
      setCancelPolicies(cp);
      setAirlinePolicies(ap);
      setPromotions(pm);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Business Rules Configuration</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123524]">Policies &amp; Promotions</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">

        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6">
            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#123524]">Airline Policy Parameters</h2>
              <div className="space-y-3">
                {airlinePolicies.map((ap) => (
                  <div key={ap.policyKey} className="grid sm:grid-cols-12 gap-3 items-center border-b border-[#f2ecdf] pb-3">
                    <div className="sm:col-span-4">
                      <div className="text-xs font-bold text-[#123524]">{ap.policyKey}</div>
                      <div className="text-[11px] text-[#6e6b62]">{ap.description}</div>
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={ap.policyValue}
                        onChange={(e) =>
                          setAirlinePolicies((prev) =>
                            prev.map((x) => (x.policyKey === ap.policyKey ? { ...x, policyValue: e.target.value } : x))
                          )
                        }
                        className="w-full px-3 py-1.5 rounded-xl border border-[#ded5c1] text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          adminApi
                            .upsertAirlinePolicy(ap)
                            .then(() => setNotice(`Updated ${ap.policyKey}.`))
                            .catch((err) => setError((err as Error).message))
                        }
                        className="px-4 py-1.5 rounded-full jetly-gold-btn text-xs font-bold"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#123524]">Dynamic Pricing Rules</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.savePricingRule(null, newRule);
                    setNotice('Pricing rule added.');
                    await loadAll();
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
                className="grid sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Min Days Before</label>
                  <input
                    type="number"
                    min={0}
                    value={newRule.minDaysBefore}
                    onChange={(e) => setNewRule({ ...newRule, minDaysBefore: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Max Days Before</label>
                  <input
                    type="number"
                    min={0}
                    value={newRule.maxDaysBefore}
                    onChange={(e) => setNewRule({ ...newRule, maxDaysBefore: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Price Multiplier</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={newRule.priceMultiplier}
                    onChange={(e) => setNewRule({ ...newRule, priceMultiplier: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  />
                </div>
                <button type="submit" className="py-2.5 rounded-full jetly-gold-btn text-xs font-bold">
                  Add Pricing Rule
                </button>
              </form>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ece5d5] text-[#6d6a61] uppercase">
                    <th className="py-2">Days Range</th>
                    <th className="py-2">Multiplier</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ecdf]">
                  {pricingRules.map((pr) => (
                    <tr key={pr.ruleId}>
                      <td className="py-2 font-semibold">
                        {pr.minDaysBefore} – {pr.maxDaysBefore} days
                      </td>
                      <td className="py-2 font-bold text-[#9c7e32]">{pr.priceMultiplier}x</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => adminApi.deletePricingRule(pr.ruleId).then(loadAll)}
                          className="text-rose-700 font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#123524]">Cancellation Refund Policies</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.saveCancellationPolicy(null, newCancel);
                    setNewCancel({ minDaysBefore: 0, maxDaysBefore: 6, refundPercent: 0, description: '' });
                    setNotice('Cancellation policy added.');
                    await loadAll();
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
                className="grid sm:grid-cols-5 gap-3 items-end"
              >
                <input
                  type="number"
                  placeholder="Min Days"
                  value={newCancel.minDaysBefore}
                  onChange={(e) => setNewCancel({ ...newCancel, minDaysBefore: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                />
                <input
                  type="number"
                  placeholder="Max Days"
                  value={newCancel.maxDaysBefore}
                  onChange={(e) => setNewCancel({ ...newCancel, maxDaysBefore: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                />
                <input
                  type="number"
                  placeholder="Refund %"
                  value={newCancel.refundPercent}
                  onChange={(e) => setNewCancel({ ...newCancel, refundPercent: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={newCancel.description}
                  onChange={(e) => setNewCancel({ ...newCancel, description: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                />
                <button type="submit" className="py-2 rounded-full jetly-gold-btn text-xs font-bold">
                  Add Policy
                </button>
              </form>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ece5d5] text-[#6d6a61] uppercase">
                    <th className="py-2">Range</th>
                    <th className="py-2">Refund %</th>
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ecdf]">
                  {cancelPolicies.map((cp) => (
                    <tr key={cp.policyId}>
                      <td className="py-2 font-semibold">
                        {cp.minDaysBefore} – {cp.maxDaysBefore} days
                      </td>
                      <td className="py-2 font-bold text-[#9c7e32]">{cp.refundPercent}%</td>
                      <td className="py-2">{cp.description}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => adminApi.deleteCancellationPolicy(cp.policyId).then(loadAll)}
                          className="text-rose-700 font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#123524]">Promotions</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.savePromotion(null, newPromo);
                    setNewPromo({ description: '', discountPercent: 10, startDate: '', endDate: '' });
                    setNotice('Promotion created.');
                    await loadAll();
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
                className="grid sm:grid-cols-5 gap-3 items-end"
              >
                <input
                  type="text"
                  placeholder="Description"
                  value={newPromo.description}
                  onChange={(e) => setNewPromo({ ...newPromo, description: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                  required
                />
                <input
                  type="number"
                  placeholder="Discount %"
                  value={newPromo.discountPercent}
                  onChange={(e) => setNewPromo({ ...newPromo, discountPercent: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                  required
                />
                <input
                  type="date"
                  value={newPromo.startDate}
                  onChange={(e) => setNewPromo({ ...newPromo, startDate: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                  required
                />
                <input
                  type="date"
                  value={newPromo.endDate}
                  onChange={(e) => setNewPromo({ ...newPromo, endDate: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-xs"
                  required
                />
                <button type="submit" className="py-2 rounded-full jetly-gold-btn text-xs font-bold">
                  Add Promo
                </button>
              </form>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ece5d5] text-[#6d6a61] uppercase">
                    <th className="py-2">Description</th>
                    <th className="py-2">Discount</th>
                    <th className="py-2">Active Period</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ecdf]">
                  {promotions.map((pm) => (
                    <tr key={pm.promotionId}>
                      <td className="py-2 font-semibold">{pm.description}</td>
                      <td className="py-2 font-bold text-[#9c7e32]">{pm.discountPercent}%</td>
                      <td className="py-2">
                        {pm.startDate} to {pm.endDate}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            adminApi
                              .deletePromotion(pm.promotionId)
                              .then(loadAll)
                              .catch((err) => setError((err as Error).message))
                          }
                          className="text-rose-700 font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
