'use client';

import { useState } from 'react';
import {
  correctInventory,
  editResource,
} from '../../lib/inventory/api';
import { can, type InventoryAction } from '../../lib/inventory/permissions';
import {
  type Resource,
  type ResourceAsset,
  type ResourceInput,
} from '../../lib/inventory/types';
import type { SessionUser } from '../../lib/useCurrentUser';
import ResourceDialog, { type DialogMode, type DialogValues } from './ResourceDialog';

type ButtonDef = {
  mode: DialogMode;
  label: string;
  action: InventoryAction;
  forResource: boolean;
};

const BUTTONS: ButtonDef[] = [
  { mode: 'edit', label: 'Edit details', action: 'editResource', forResource: true },
  { mode: 'correction', label: 'Correct stock', action: 'correctStock', forResource: true },
];

type Props = {
  user: SessionUser;
  resource?: Resource;
  assets?: ResourceAsset[];
  onDone: (message: string, saved: Resource) => void;
};

export default function InventoryActions({ user, resource, assets = [], onDone }: Props) {
  const [mode, setMode] = useState<DialogMode | null>(null);

  // Only the actions this role is allowed to take are shown.
  // The server still checks every request.
  const buttons = BUTTONS.filter(
    (b) => can(user.role, b.action) && b.forResource === (resource !== undefined)
  );

  async function perform(current: DialogMode, values: DialogValues) {
    const n = (key: string) => Number(values[key]);
    const text = (key: string) => (values[key] ?? '').trim();

    if (current === 'edit') {
      if (!resource) throw new Error('No resource selected.');
      const input: ResourceInput = {
        name: text('name'),
        type: text('type'),
        category: text('category'),
        unitOfMeasure: text('unitOfMeasure'),
        description: text('description'),
        location: text('location'),
        preferredVendorId: text('preferredVendorId') ? n('preferredVendorId') : null,
        active: text('active') === 'true',
        reorderLevel: n('reorderLevel'),
      };
      const saved = await editResource(resource.id, input, user);
      return { saved, message: `${saved.name} was updated.` };
    }

    if (!resource) throw new Error('No resource selected.');
    const saved = await correctInventory(
      resource.id,
      resource.trackingMethod === 'INDIVIDUAL'
        ? {
            trackingMethod: 'INDIVIDUAL',
            assets: assets.flatMap((asset) =>
              values[`correctAsset-${asset.id}`] === 'true'
                ? [{
                    assetId: asset.id,
                    status: values[`assetStatus-${asset.id}`] as ResourceAsset['status'],
                  }]
                : [],
            ),
            reason: text('reason'),
          }
        : {
            trackingMethod: 'QUANTITY',
            newQuantity: n('newQuantity'),
            reason: text('reason'),
          },
      user,
    );
    return { saved, message: `${saved.name} stock quantity corrected.` };
  }

  async function handleSubmit(values: DialogValues) {
    if (!mode) return;
    const { saved, message } = await perform(mode, values);
    setMode(null);
    onDone(message, saved);
  }

  if (buttons.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {buttons.map((b, i) => (
          <button
            key={b.mode}
            type="button"
            onClick={() => setMode(b.mode)}
            className={
              i === 0
                ? 'rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2a4d45]'
                : 'rounded-lg border border-[#1f3d36] bg-white px-4 py-2.5 text-sm text-[#1f3d36] hover:bg-[#f7f5ef]'
            }
          >
            {b.mode === 'correction' && resource?.trackingMethod === 'INDIVIDUAL'
              ? 'Correct assets'
              : b.label}
          </button>
        ))}
      </div>
      {mode && (
        <ResourceDialog
          key={mode}
          mode={mode}
          resource={resource}
          assets={assets}
          onClose={() => setMode(null)}
          onSubmit={handleSubmit}
        />
      )}
    </>
  );
}
