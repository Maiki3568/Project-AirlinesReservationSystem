/**
 * Administrator configuration page for airline parameters, dynamic pricing rules,
 * cancellation refund tiers, and promotional campaigns.
 */
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminSidebar } from '../../components/AdminSidebar';
import { Skeleton } from '../../components/ui/skeleton';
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
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Business Rules Configuration</p>
          <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">Policies and Promotions</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-900">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6 min-w-0">
            {loading && airlinePolicies.length === 0 ? (
              <div className="space-y-4">
                <Skeleton className="h-44 w-full rounded-2xl bg-[#E4DCC6]/60" />
                <Skeleton className="h-44 w-full rounded-2xl bg-[#E4DCC6]/50" />
              </div>
            ) : (
              <>
                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Airline Policy Parameters</h2>
                  <div className="space-y-3">
                    {airlinePolicies.map((ap) => (
                      <div key={ap.policyKey} className="grid sm:grid-cols-12 gap-3 items-center border-b border-[#EFE9DA] pb-3.5">
                        <div className="sm:col-span-4">
                          <div className="font-mono-num text-sm font-bold text-[#0E2D1F]">{ap.policyKey}</div>
                          <div className="text-xs text-[#4C534B]">{ap.description}</div>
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
                            className="font-mono-num w-full px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-[15px]"
                          />
                        </div>
                        <div className="sm:col-span-3 sm:text-right">
                          <button
                            type="button"
                            onClick={() =>
                              adminApi
                                .upsertAirlinePolicy(ap)
                                .then(() => {
                                  const msg = `Updated ${ap.policyKey}.`;
                                  setNotice(msg);
                                  toast.success(msg);
                                })
                                .catch((err) => {
                                  const msg = (err as Error).message;
                                  setError(msg);
                                  toast.error(msg);
                                })
                            }
                            className="px-5 py-2 min-h-[40px] rounded-full jetly-gold-btn text-sm font-bold"
                          >
                            Update
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Dynamic Pricing Rules</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await adminApi.savePricingRule(null, newRule);
                        const msg = 'Pricing rule added.';
                        setNotice(msg);
                        toast.success(msg);
                        await loadAll();
                      } catch (err) {
                        const msg = (err as Error).message;
                        setError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="grid sm:grid-cols-4 gap-3.5 items-end"
                  >
                    <div>
                      <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Min Days Before</label>
                      <input
                        type="number"
                        min={0}
                        value={newRule.minDaysBefore}
                        onChange={(e) => setNewRule({ ...newRule, minDaysBefore: Number(e.target.value) })}
                        className="font-mono-num w-full px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-[15px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Max Days Before</label>
                      <input
                        type="number"
                        min={0}
                        value={newRule.maxDaysBefore}
                        onChange={(e) => setNewRule({ ...newRule, maxDaysBefore: Number(e.target.value) })}
                        className="font-mono-num w-full px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-[15px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Price Multiplier</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={newRule.priceMultiplier}
                        onChange={(e) => setNewRule({ ...newRule, priceMultiplier: Number(e.target.value) })}
                        className="font-mono-num w-full px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-[15px]"
                      />
                    </div>
                    <button type="submit" className="py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold">
                      Add Pricing Rule
                    </button>
                  </form>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm min-w-[420px]">
                      <thead>
                        <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                          <th className="py-2.5">Days Range</th>
                          <th className="py-2.5">Multiplier</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE9DA]">
                        {pricingRules.map((pr) => (
                          <tr key={pr.ruleId}>
                            <td className="py-3 font-mono-num font-semibold text-[#0E2D1F]">
                              {pr.minDaysBefore} – {pr.maxDaysBefore} days
                            </td>
                            <td className="py-3 font-mono-num font-bold text-[#745815]">{pr.priceMultiplier}x</td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .deletePricingRule(pr.ruleId)
                                    .then(() => {
                                      toast.success('Pricing rule deleted.');
                                      return loadAll();
                                    })
                                    .catch((err) => toast.error((err as Error).message))
                                }
                                className="px-3 py-1.5 min-h-[36px] rounded-lg text-rose-700 font-semibold hover:bg-rose-50"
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

                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Cancellation Refund Policies</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await adminApi.saveCancellationPolicy(null, newCancel);
                        setNewCancel({ minDaysBefore: 0, maxDaysBefore: 6, refundPercent: 0, description: '' });
                        const msg = 'Cancellation policy added.';
                        setNotice(msg);
                        toast.success(msg);
                        await loadAll();
                      } catch (err) {
                        const msg = (err as Error).message;
                        setError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="grid sm:grid-cols-5 gap-3.5 items-end"
                  >
                    <input
                      type="number"
                      placeholder="Min Days"
                      value={newCancel.minDaysBefore}
                      onChange={(e) => setNewCancel({ ...newCancel, minDaysBefore: Number(e.target.value) })}
                      className="font-mono-num px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Max Days"
                      value={newCancel.maxDaysBefore}
                      onChange={(e) => setNewCancel({ ...newCancel, maxDaysBefore: Number(e.target.value) })}
                      className="font-mono-num px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Refund %"
                      value={newCancel.refundPercent}
                      onChange={(e) => setNewCancel({ ...newCancel, refundPercent: Number(e.target.value) })}
                      className="font-mono-num px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={newCancel.description}
                      onChange={(e) => setNewCancel({ ...newCancel, description: e.target.value })}
                      className="px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                    />
                    <button type="submit" className="py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold">
                      Add Policy
                    </button>
                  </form>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm min-w-[460px]">
                      <thead>
                        <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                          <th className="py-2.5">Range</th>
                          <th className="py-2.5">Refund %</th>
                          <th className="py-2.5">Description</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE9DA]">
                        {cancelPolicies.map((cp) => (
                          <tr key={cp.policyId}>
                            <td className="py-3 font-mono-num font-semibold text-[#0E2D1F]">
                              {cp.minDaysBefore} – {cp.maxDaysBefore} days
                            </td>
                            <td className="py-3 font-mono-num font-bold text-[#745815]">{cp.refundPercent}%</td>
                            <td className="py-3">{cp.description}</td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .deleteCancellationPolicy(cp.policyId)
                                    .then(() => {
                                      toast.success('Cancellation policy deleted.');
                                      return loadAll();
                                    })
                                    .catch((err) => toast.error((err as Error).message))
                                }
                                className="px-3 py-1.5 min-h-[36px] rounded-lg text-rose-700 font-semibold hover:bg-rose-50"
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

                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Promotions</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await adminApi.savePromotion(null, newPromo);
                        setNewPromo({ description: '', discountPercent: 10, startDate: '', endDate: '' });
                        const msg = 'Promotion created.';
                        setNotice(msg);
                        toast.success(msg);
                        await loadAll();
                      } catch (err) {
                        const msg = (err as Error).message;
                        setError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="grid sm:grid-cols-5 gap-3.5 items-end"
                  >
                    <input
                      type="text"
                      placeholder="Description"
                      value={newPromo.description}
                      onChange={(e) => setNewPromo({ ...newPromo, description: e.target.value })}
                      className="px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Discount %"
                      value={newPromo.discountPercent}
                      onChange={(e) => setNewPromo({ ...newPromo, discountPercent: Number(e.target.value) })}
                      className="font-mono-num px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                      required
                    />
                    <input
                      type="date"
                      value={newPromo.startDate}
                      onChange={(e) => setNewPromo({ ...newPromo, startDate: e.target.value })}
                      className="font-mono-num px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                      required
                    />
                    <input
                      type="date"
                      value={newPromo.endDate}
                      onChange={(e) => setNewPromo({ ...newPromo, endDate: e.target.value })}
                      className="font-mono-num px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D8CEB4] text-sm"
                      required
                    />
                    <button type="submit" className="py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold">
                      Add Promo
                    </button>
                  </form>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm min-w-[460px]">
                      <thead>
                        <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                          <th className="py-2.5">Description</th>
                          <th className="py-2.5">Discount</th>
                          <th className="py-2.5">Active Period</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE9DA]">
                        {promotions.map((pm) => (
                          <tr key={pm.promotionId}>
                            <td className="py-3 font-semibold text-[#0E2D1F]">{pm.description}</td>
                            <td className="py-3 font-mono-num font-bold text-[#745815]">{pm.discountPercent}%</td>
                            <td className="py-3 font-mono-num">
                              {pm.startDate} to {pm.endDate}
                            </td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .deletePromotion(pm.promotionId)
                                    .then(() => {
                                      toast.success('Promotion deleted.');
                                      return loadAll();
                                    })
                                    .catch((err) => {
                                      const msg = (err as Error).message;
                                      setError(msg);
                                      toast.error(msg);
                                    })
                                }
                                className="px-3 py-1.5 min-h-[36px] rounded-lg text-rose-700 font-semibold hover:bg-rose-50"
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
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
