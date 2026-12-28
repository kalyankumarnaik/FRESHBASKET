'use client';

import React, { useState } from 'react';
import { PackagePlus } from 'lucide-react';

interface StockReceivingPanelProps {
  batches: any[];
  onAdjust: (payload: {
    warehouseId: string;
    variantId: string;
    batchId: string;
    type: 'DAMAGE_WRITE_OFF' | 'EXPIRED_WRITE_OFF' | 'MANUAL_ADJUSTMENT';
    quantityDelta: number;
    reason: string;
  }) => Promise<void>;
}

export function StockReceivingPanel({ batches, onAdjust }: StockReceivingPanelProps) {
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [type, setType] = useState<'DAMAGE_WRITE_OFF' | 'EXPIRED_WRITE_OFF' | 'MANUAL_ADJUSTMENT'>('DAMAGE_WRITE_OFF');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const batch = batches.find((b) => b.id === selectedBatchId);
    if (!batch) return;
    const magnitude = Math.max(1, Math.abs(Number(qty) || 1));
    const delta = type === 'MANUAL_ADJUSTMENT' ? Number(qty) : -magnitude;
    setSaving(true);
    try {
      await onAdjust({
        warehouseId: batch.warehouseId,
        variantId: batch.variantId,
        batchId: batch.id,
        type,
        quantityDelta: delta,
        reason,
      });
      setReason('');
      setQty('1');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="hub-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#202820]">
          <PackagePlus className="h-4 w-4 text-[#218C4B]" /> Record Damage / Expiry / Ledger Adjustment
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <select
            required
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2 md:col-span-2"
          >
            <option value="">Select inventory batch...</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.batchNumber} — {b.variant?.product?.name} (Avail: {b.availableQty})
              </option>
            ))}
          </select>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            className="rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2"
          >
            <option value="DAMAGE_WRITE_OFF">Damage Write-off</option>
            <option value="EXPIRED_WRITE_OFF">Expired Write-off</option>
            <option value="MANUAL_ADJUSTMENT">Manual Adjustment</option>
          </select>
          <input
            type="number"
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Quantity"
            className="rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            required
            minLength={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Audit reason (e.g. bruising found during morning grading)"
            className="flex-1 rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={saving || !selectedBatchId}
            className="rounded-xl bg-[#218C4B] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
          >
            {saving ? 'Recording...' : 'Commit to Ledger'}
          </button>
        </div>
      </form>

      <div className="hub-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBF6] border-b border-[#DFE8DD] text-[#5C6B5C]">
            <tr>
              <th className="p-3.5">Batch #</th>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Available</th>
              <th className="p-3.5">Reserved</th>
              <th className="p-3.5">Damaged</th>
              <th className="p-3.5">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF3EA]">
            {batches.map((b) => (
              <tr key={b.id}>
                <td className="p-3.5 font-mono font-bold">{b.batchNumber}</td>
                <td className="p-3.5 font-semibold">{b.variant?.product?.name}</td>
                <td className="p-3.5 font-bold">{b.availableQty}</td>
                <td className="p-3.5">{b.reservedQty}</td>
                <td className="p-3.5 text-amber-700 font-semibold">{b.damagedQty ?? 0}</td>
                <td className="p-3.5 font-bold text-[#218C4B]">{b.qualityStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
