'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { getVendors, type VendorOption } from '../../app/api/vendorsApi';
import {
  RESOURCE_CATEGORIES,
  RESOURCE_CATEGORY_UNITS,
  RESOURCE_TYPES,
  type AssetStatus,
  type ResourceAsset,
  type Resource,
} from '../../lib/inventory/types';

export type DialogMode = 'edit' | 'correction';
export type DialogValues = Record<string, string>;

const fieldClass = 'mt-1 block w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm';
const TITLES: Record<DialogMode, string> = {
  edit: 'Edit resource',
  correction: 'Correct inventory',
};

const ASSET_STATUSES: readonly AssetStatus[] = [
  'AVAILABLE',
  'RESERVED',
  'ISSUED',
  'RETURN_PENDING',
  'DAMAGED',
  'MISSING',
  'DISPOSED',
];

function initialValues(
  mode: DialogMode,
  resource?: Resource,
  assets: ResourceAsset[] = [],
): DialogValues {
  if (!resource) return {};
  if (mode === 'correction') {
    return {
      newQuantity: String(resource.total),
      reason: '',
      ...Object.fromEntries(
        assets.flatMap((asset) => [
          [`correctAsset-${asset.id}`, 'false'],
          [`assetStatus-${asset.id}`, asset.status],
        ]),
      ),
    };
  }
  return {
    name: resource.name,
    type: resource.type,
    category: resource.category,
    unitOfMeasure: resource.unitOfMeasure,
    description: resource.description,
    location: resource.location,
    reorderLevel: String(resource.reorderLevel),
    preferredVendorId: resource.preferredVendorId == null ? '' : String(resource.preferredVendorId),
    active: String(resource.active),
  };
}

type Props = {
  mode: DialogMode;
  resource?: Resource;
  assets?: ResourceAsset[];
  onClose: () => void;
  onSubmit: (values: DialogValues) => Promise<void>;
};

export default function ResourceDialog({ mode, resource, assets = [], onClose, onSubmit }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<DialogValues>(() => initialValues(mode, resource, assets));
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [optionsError, setOptionsError] = useState('');
  const [optionsLoading, setOptionsLoading] = useState(mode === 'edit');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const unitOptions = RESOURCE_CATEGORIES.includes(values.category as typeof RESOURCE_CATEGORIES[number])
    ? RESOURCE_CATEGORY_UNITS[values.category as keyof typeof RESOURCE_CATEGORY_UNITS]
    : [];

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (mode !== 'edit') return;
    let active = true;
    getVendors().then((vendorOptions) => {
      if (active) {
        setVendors(vendorOptions);
      }
    }).catch(error => {
      if (active) setOptionsError(error instanceof Error ? error.message : 'Unable to load vendors.');
    }).finally(() => {
      if (active) setOptionsLoading(false);
    });
    return () => { active = false; };
  }, [mode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (mode === 'correction' && !values.reason.trim()) {
      setFormError('Enter a reason for correcting stock.');
      return;
    }
    const isIndividualCorrection =
      mode === 'correction' && resource?.trackingMethod === 'INDIVIDUAL';
    const selectedAssets = assets.filter(
      (asset) => values[`correctAsset-${asset.id}`] === 'true',
    );
    if (isIndividualCorrection && selectedAssets.length === 0) {
      setFormError('Select at least one asset to correct.');
      return;
    }
    for (const key of mode === 'edit'
      ? ['name', 'type', 'category', 'unitOfMeasure', 'reorderLevel']
      : isIndividualCorrection
        ? []
        : ['newQuantity']) {
      const value = values[key]?.trim();
      if (!value) {
        setFormError(`Enter ${key === 'newQuantity' ? 'a new quantity' : key}.`);
        return;
      }
      if (['reorderLevel', 'newQuantity'].includes(key) && (!Number.isInteger(Number(value)) || Number(value) < 0)) {
        setFormError(`${key === 'newQuantity' ? 'New quantity' : key} must be a whole number of 0 or more.`);
        return;
      }
    }
    if (
      isIndividualCorrection &&
      selectedAssets.some(
        (asset) => !ASSET_STATUSES.includes(values[`assetStatus-${asset.id}`] as AssetStatus),
      )
    ) {
      setFormError('Choose a valid status for every selected asset.');
      return;
    }
    if (mode === 'edit' && (!RESOURCE_TYPES.includes(values.type as typeof RESOURCE_TYPES[number]) || !RESOURCE_CATEGORIES.includes(values.category as typeof RESOURCE_CATEGORIES[number]) || !unitOptions.some(unit => unit === values.unitOfMeasure))) {
      setFormError('Choose a valid resource type, category, and unit of measure.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save the resource.');
      setSubmitting(false);
    }
  }

  function field(name: string, label: string, value: string, update: (value: string) => void, type = 'text') {
    return <label key={name} className="block text-sm font-medium">{label}<input type={type} min={type === 'number' ? 0 : undefined} step={type === 'number' ? 1 : undefined} required={['name', 'quantity', 'reorderLevel', 'newQuantity'].includes(name)} value={value} onChange={event => update(event.target.value)} className={fieldClass} /></label>;
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dialog-title" className="m-auto w-full max-w-xl rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-6 text-[#1f3d36] backdrop:bg-black/40">
      <form onSubmit={handleSubmit}>
        <h2 id="dialog-title" className="text-lg font-semibold">{TITLES[mode]}</h2>
        {resource && <p className="mt-1 text-sm text-[#5f6b66]">{resource.name}</p>}
        {formError && <p role="alert" className="mt-4 rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-3 py-2 text-sm text-[#7a3a24]">{formError}</p>}
        {optionsError && <p role="alert" className="mt-4 rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-3 py-2 text-sm text-[#7a3a24]">Could not load vendors: {optionsError}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {mode === 'edit' ? <>
            {field('name', 'Resource name', values.name ?? '', value => setValues(current => ({ ...current, name: value })))}
            <label className="block text-sm font-medium">Type<select disabled value={values.type} className={fieldClass}>{RESOURCE_TYPES.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            <label className="block text-sm font-medium">Category<select value={values.category} onChange={event => setValues(current => ({ ...current, category: event.target.value, unitOfMeasure: '' }))} className={fieldClass}>{RESOURCE_CATEGORIES.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            <label className="block text-sm font-medium">Unit of measure<select value={values.unitOfMeasure} onChange={event => setValues(current => ({ ...current, unitOfMeasure: event.target.value }))} className={fieldClass}>{unitOptions.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            {field('reorderLevel', 'Reorder level', values.reorderLevel ?? '', value => setValues(current => ({ ...current, reorderLevel: value })), 'number')}
            {field('location', 'Location', values.location ?? '', value => setValues(current => ({ ...current, location: value })))}
            <label className="block text-sm font-medium">Preferred vendor<select value={values.preferredVendorId ?? ''} onChange={event => setValues(current => ({ ...current, preferredVendorId: event.target.value }))} className={fieldClass}><option value="">No preferred vendor</option>{vendors.map(vendor => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}</select></label>
            <label className="block text-sm font-medium sm:col-span-2">Description<textarea rows={3} value={values.description ?? ''} onChange={event => setValues(current => ({ ...current, description: event.target.value }))} className={fieldClass} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.active === 'true'} onChange={event => setValues(current => ({ ...current, active: String(event.target.checked) }))} />Active</label>
          </> : <>
            {resource?.trackingMethod === 'INDIVIDUAL' ? (
              <div className="space-y-2 sm:col-span-2">
                {assets.length === 0 ? (
                  <p className="text-sm text-[#5f6b66]">There are no registered assets to correct.</p>
                ) : assets.map((asset) => (
                  <label key={asset.id} className="grid items-center gap-2 rounded border border-[#e3e0d8] p-3 text-sm sm:grid-cols-[auto_1fr_12rem]">
                    <input
                      type="checkbox"
                      checked={values[`correctAsset-${asset.id}`] === 'true'}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        [`correctAsset-${asset.id}`]: String(event.target.checked),
                      }))}
                    />
                    <span><strong>{asset.assetCode}</strong> · {asset.status}</span>
                    <select
                      aria-label={`Corrected status for ${asset.assetCode}`}
                      value={values[`assetStatus-${asset.id}`] ?? asset.status}
                      disabled={values[`correctAsset-${asset.id}`] !== 'true'}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        [`assetStatus-${asset.id}`]: event.target.value,
                      }))}
                      className={fieldClass}
                    >
                      {ASSET_STATUSES.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            ) : (
              field('newQuantity', 'New quantity', values.newQuantity ?? '', value => setValues(current => ({ ...current, newQuantity: value })), 'number')
            )}
            {field('reason', 'Reason', values.reason ?? '', value => setValues(current => ({ ...current, reason: value })))}
          </>}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#1f3d36] bg-white px-4 py-2 text-sm text-[#1f3d36]">Cancel</button>
          <button type="submit" disabled={submitting || optionsLoading || Boolean(optionsError)} className="rounded-lg bg-[#1f3d36] px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{submitting ? 'Saving…' : optionsLoading ? 'Loading options…' : 'Save'}</button>
        </div>
      </form>
    </dialog>
  );
}
