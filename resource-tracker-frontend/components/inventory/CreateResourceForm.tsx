'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/lib/useCurrentUser';
import {
  addResource,
  registerResourceAssets,
} from '@/lib/inventory/api';
import { getVendors, type VendorOption } from '@/app/api/vendorsApi';
import {
  isResourceCategory,
  isResourceType,
  isUnitAllowedForCategory,
  isUnitOfMeasure,
  RESOURCE_CATEGORIES,
  RESOURCE_CATEGORY_UNITS,
  RESOURCE_TYPES,
  type AssetRegistrationInput,
  type CreateResourceInput,
  type Resource,
  type ResourceAsset,
  type TrackingMethod,
} from '@/lib/inventory/types';

const fieldClass =
  'mt-1 block w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1f3d36]';

export default function CreateResourceForm() {
  const router = useRouter();
  const { user, loading } = useCurrentUser();
  const [values, setValues] = useState({
    name: '',
    type: '',
    trackingMethod: 'QUANTITY' as TrackingMethod,
    category: '',
    unitOfMeasure: '',
    quantity: '',
    description: '',
    location: '',
    reorderLevel: '',
    preferredVendorId: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdResource, setCreatedResource] = useState<Resource | null>(null);
  const [assetRows, setAssetRows] = useState<Array<AssetRegistrationInput & { rowId: number }>>([
    { rowId: 1, assetCode: '', serialNumber: '', location: '' },
  ]);
  const [nextAssetRowId, setNextAssetRowId] = useState(2);
  const [savingAssets, setSavingAssets] = useState(false);
  const [registeredAssets, setRegisteredAssets] = useState<ResourceAsset[] | null>(null);
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [vendorsError, setVendorsError] = useState('');
  const category = isResourceCategory(values.category) ? values.category : null;
  const unitOptions = category ? RESOURCE_CATEGORY_UNITS[category] : [];
  const isExternal = values.type === 'EXTERNAL';
  const isInternal = values.type === 'INTERNAL';
  const isIndividual = isInternal && values.trackingMethod === 'INDIVIDUAL';

  useEffect(() => {
    if (!isExternal) return;
    let active = true;
    getVendors()
      .then((result) => {
        if (active) setVendors(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setVendorsError(
            cause instanceof Error ? cause.message : 'Unable to load vendors.'
          );
        }
      })
      .finally(() => {
        if (active) setVendorsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isExternal]);

  function updateValue(name: keyof typeof values, value: string) {
    if (name === 'type') {
      setVendorsLoading(value === 'EXTERNAL');
      setVendorsError('');
    }
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === 'category'
        ? {
            unitOfMeasure:
              current.type === 'INTERNAL' &&
              current.trackingMethod === 'INDIVIDUAL'
                ? 'unit'
                : '',
          }
        : {}),
      ...(name === 'trackingMethod'
        ? {
            unitOfMeasure:
              value === 'INDIVIDUAL' ? 'unit' : current.unitOfMeasure,
          }
        : {}),
      ...(name === 'type'
        ? {
            preferredVendorId: value === 'EXTERNAL' ? current.preferredVendorId : '',
            trackingMethod: 'QUANTITY' as TrackingMethod,
            quantity: value === 'EXTERNAL' ? '' : current.quantity,
            reorderLevel: value === 'EXTERNAL' ? '' : current.reorderLevel,
          }
        : {}),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!user || user.role !== 'managing_director') {
      setError('Only managing directors can create resources.');
      return;
    }

    const name = values.name.trim();
    if (!name) {
      setError('Enter a resource name.');
      return;
    }

    const trackingMethod = isInternal ? values.trackingMethod : 'QUANTITY';
    const unitOfMeasure = isIndividual ? 'unit' : values.unitOfMeasure;
    const quantity =
      isInternal && trackingMethod === 'QUANTITY' && values.quantity !== ''
        ? Number(values.quantity)
        : undefined;
    const reorderLevel =
      isInternal && values.reorderLevel !== ''
        ? Number(values.reorderLevel)
        : undefined;
    const preferredVendorId = isExternal && values.preferredVendorId !== ''
      ? Number(values.preferredVendorId)
      : undefined;

    if (
      !isResourceType(values.type) ||
      (isInternal && !['QUANTITY', 'INDIVIDUAL'].includes(values.trackingMethod)) ||
      !isResourceCategory(values.category) ||
      !isUnitOfMeasure(unitOfMeasure) ||
      (!isIndividual &&
        !isUnitAllowedForCategory(values.category, unitOfMeasure))
    ) {
      setError('Choose a resource type, category, and valid unit of measure.');
      return;
    }

    if (
      (isInternal && trackingMethod === 'QUANTITY' && quantity === undefined) ||
      (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0)) ||
      (reorderLevel !== undefined && (!Number.isInteger(reorderLevel) || reorderLevel < 0)) ||
      (preferredVendorId !== undefined &&
        (!Number.isInteger(preferredVendorId) || preferredVendorId < 0))
    ) {
      setError('Quantity, reorder level, and vendor selection must be valid.');
      return;
    }

    const input: CreateResourceInput = {
      name,
      type: values.type,
      trackingMethod,
      category: values.category,
      unitOfMeasure,
      quantity,
      description: values.description.trim() || undefined,
      location: values.location.trim() || undefined,
      reorderLevel,
      preferredVendorId,
    };

    setSaving(true);
    try {
      const saved = await addResource(input, user);
      setCreatedResource(saved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create the resource.');
    } finally {
      setSaving(false);
    }
  }

  async function submitAssets(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      if (!createdResource) return;
      if (!user || user.role !== 'managing_director') {
        setError('Only managing directors can register resource assets.');
        return;
      }
      setError('');

      const assets = assetRows.map(({ assetCode, serialNumber, location }) => ({
        assetCode: assetCode.trim(),
        serialNumber: serialNumber?.trim() || undefined,
        location: location?.trim() || undefined,
      }));
      if (assets.some((asset) => !asset.assetCode)) {
        setError('Enter an asset code for every asset.');
        return;
      }

      const duplicate = (value: string, values: string[]) =>
        values.filter((item) => item && item.toLocaleLowerCase() === value.toLocaleLowerCase()).length > 1;
      if (
        assets.some((asset) => duplicate(asset.assetCode, assets.map((item) => item.assetCode))) ||
        assets.some((asset) => asset.serialNumber && duplicate(asset.serialNumber, assets.flatMap((item) => item.serialNumber ?? [])))
      ) {
        setError('Asset codes and non-empty serial numbers must be unique within this registration.');
        return;
      }

      setSavingAssets(true);
      try {
        const savedAssets = await registerResourceAssets(
          createdResource.id,
          assets,
          user,
        );
        setRegisteredAssets(savedAssets);
      } catch (cause) {
        setError(
          `The resource was created, but its assets could not be registered: ${
            cause instanceof Error ? cause.message : 'Unable to register assets.'
          }`,
        );
      } finally {
        setSavingAssets(false);
      }
    }

  if (loading) {
    return <main className="p-6 text-sm text-[#5f6b66]">Checking access…</main>;
  }

  if (user?.role !== 'managing_director') {
    return (
      <main className="mx-auto w-full space-y-4 p-6">
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="text-sm text-[#5f6b66]">
          Only managing directors can create resources.
        </p>
        <Link href="/inventory" className="text-sm text-[#1f3d36] underline">
          Return to inventory
        </Link>
      </main>
    );
  }

  if (createdResource?.trackingMethod === 'INDIVIDUAL') {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-6 p-6">
        <header>
          <h1 className="text-2xl font-semibold">Register assets for {createdResource.name}</h1>
          <p className="mt-1 text-sm text-[#5f6b66]">
            The resource is created. Register each physical item with its unique asset code.
          </p>
        </header>
        {error && (
          <p role="alert" className="rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-4 py-3 text-sm text-[#7a3a24]">
            {error}
          </p>
        )}
        {registeredAssets ? (
          <section className="space-y-4 rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-5">
            <p role="status" className="text-sm text-[#5f6b66]">
              Registered {registeredAssets.length} asset{registeredAssets.length === 1 ? '' : 's'}.
            </p>
            <ul className="space-y-2 text-sm">
              {registeredAssets.map((asset) => (
                <li key={asset.id} className="rounded border border-[#e3e0d8] px-3 py-2">
                  <span className="font-medium">{asset.assetCode}</span>
                  {asset.serialNumber && <span className="ml-2 text-[#5f6b66]">Serial: {asset.serialNumber}</span>}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setRegisteredAssets(null);
                  setAssetRows([{ rowId: nextAssetRowId, assetCode: '', serialNumber: '', location: '' }]);
                  setNextAssetRowId((id) => id + 1);
                }}
                className="rounded-lg border border-[#1f3d36] px-4 py-2.5 text-sm text-[#1f3d36]"
              >
                Register more assets
              </button>
              <Link href={`/inventory/${createdResource.id}`} className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white">
                View resource
              </Link>
            </div>
          </section>
        ) : (
          <form onSubmit={submitAssets} className="space-y-4 rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-5">
            {assetRows.map((asset, index) => (
              <fieldset key={asset.rowId} className="grid gap-3 rounded-lg border border-[#e3e0d8] p-4 sm:grid-cols-3">
                <legend className="px-1 text-sm font-medium">Asset {index + 1}</legend>
                <label className="text-sm font-medium">
                  Asset code
                  <input
                    required
                    maxLength={80}
                    value={asset.assetCode}
                    onChange={(event) => setAssetRows((rows) => rows.map((row) =>
                      row.rowId === asset.rowId ? { ...row, assetCode: event.target.value } : row
                    ))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-sm font-medium">
                  Serial number (optional)
                  <input
                    maxLength={120}
                    value={asset.serialNumber ?? ''}
                    onChange={(event) => setAssetRows((rows) => rows.map((row) =>
                      row.rowId === asset.rowId ? { ...row, serialNumber: event.target.value } : row
                    ))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-sm font-medium">
                  Location (optional)
                  <input
                    maxLength={120}
                    value={asset.location ?? ''}
                    onChange={(event) => setAssetRows((rows) => rows.map((row) =>
                      row.rowId === asset.rowId ? { ...row, location: event.target.value } : row
                    ))}
                    className={fieldClass}
                  />
                </label>
                {assetRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setAssetRows((rows) => rows.filter((row) => row.rowId !== asset.rowId))}
                    className="text-left text-sm text-[#7a3a24] underline sm:col-span-3"
                  >
                    Remove asset
                  </button>
                )}
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setAssetRows((rows) => [...rows, { rowId: nextAssetRowId, assetCode: '', serialNumber: '', location: '' }]);
                  setNextAssetRowId((id) => id + 1);
                }}
                className="rounded-lg border border-[#1f3d36] px-4 py-2.5 text-sm text-[#1f3d36]"
              >
                Add another asset
              </button>
              <button
                type="submit"
                disabled={savingAssets}
                className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {savingAssets ? 'Registering…' : 'Register assets'}
              </button>
              <Link href="/inventory/managing-director" className="px-4 py-2.5 text-sm text-[#1f3d36] underline">
                Return to inventory
              </Link>
            </div>
          </form>
        )}
      </main>
    );
  }

  if (createdResource) {
    return (
      <main className="mx-auto w-full space-y-4 p-6">
        <h1 className="text-2xl font-semibold">Resource created</h1>
        <p role="status" className="text-sm text-[#5f6b66]">
          {createdResource.name} was added to the inventory.
        </p>
        <Link
          href="/inventory/managing-director"
          className="inline-flex rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2a4d45]"
        >
          Return to inventory
        </Link>
      </main>
    );
  }
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Add resource</h1>
          <p className="mt-1 text-sm text-[#5f6b66]">
            {isExternal
              ? 'Create an external resource.'
              : 'Create an internal resource.'}
          </p>
        </div>
        <Link
          href="/inventory/managing-director"
          className="text-sm text-[#1f3d36] underline"
        >
          Back to inventory
        </Link>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-4 py-3 text-sm text-[#7a3a24]"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={submit}
        className="grid gap-4 rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-5 sm:grid-cols-2"
      >
        <label className="text-sm font-medium">
          Resource name
          <input
            required
            maxLength={120}
            value={values.name}
            onChange={(event) => updateValue('name', event.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-medium">
          Resource type
          <select
            required
            value={values.type}
            onChange={(event) => updateValue('type', event.target.value)}
            className={fieldClass}
          >
            <option value="">Select type</option>
            {RESOURCE_TYPES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        {isInternal && (
          <label className="text-sm font-medium">
            Inventory tracking
            <select
              value={values.trackingMethod}
              onChange={(event) => updateValue('trackingMethod', event.target.value)}
              className={fieldClass}
            >
              <option value="QUANTITY">Track by quantity</option>
              <option value="INDIVIDUAL">Track each asset individually</option>
            </select>
          </label>
        )}

        <label className="text-sm font-medium">
          Category
          <select
            required
            value={values.category}
            onChange={(event) => updateValue('category', event.target.value)}
            className={fieldClass}
          >
            <option value="">Select category</option>
            {RESOURCE_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        {!isIndividual && (
          <label className="text-sm font-medium">
            Unit of measure
            <select
              required
              disabled={!category}
              value={values.unitOfMeasure}
              onChange={(event) => updateValue('unitOfMeasure', event.target.value)}
              className={fieldClass}
            >
              <option value="">Select unit</option>
              {unitOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}

        {isInternal && (
          <>
            {values.trackingMethod === 'QUANTITY' && (
              <label className="text-sm font-medium">
                Opening quantity
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={values.quantity}
                  onChange={(event) => updateValue('quantity', event.target.value)}
                  className={fieldClass}
                />
              </label>
            )}

            <label className="text-sm font-medium">
              Reorder level
              <input
                type="number"
                min="0"
                step="1"
                value={values.reorderLevel}
                onChange={(event) => updateValue('reorderLevel', event.target.value)}
                className={fieldClass}
              />
            </label>
            {isIndividual && (
              <p className="text-sm text-[#5f6b66] sm:col-span-2">
                Register each physical asset after creating this resource. The backend assigns its inventory status.
              </p>
            )}
          </>
        )}

        <label className="text-sm font-medium">
          Location
          <input
            maxLength={120}
            value={values.location}
            onChange={(event) => updateValue('location', event.target.value)}
            className={fieldClass}
          />
        </label>

        {isExternal && (
          <label className="text-sm font-medium">
            Vendor
            <select
              value={values.preferredVendorId}
              disabled={vendorsLoading || Boolean(vendorsError)}
              onChange={(event) =>
                updateValue('preferredVendorId', event.target.value)
              }
              className={fieldClass}
            >
              <option value="">
                {vendorsLoading
                  ? 'Loading vendors…'
                  : vendorsError
                    ? 'Vendors unavailable'
                    : 'Select vendor (optional)'}
              </option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </select>
            {vendorsError && (
              <span role="alert" className="mt-1 block text-xs text-[#7a3a24]">
                Could not load vendors: {vendorsError}
              </span>
            )}
          </label>
        )}

        <label className="text-sm font-medium sm:col-span-2">
          Description
          <textarea
            maxLength={500}
            rows={4}
            value={values.description}
            onChange={(event) => updateValue('description', event.target.value)}
            className={fieldClass}
          />
        </label>

        {isExternal && (
          <p className="text-sm text-[#5f6b66] sm:col-span-2">
            External resources are not assigned to a department.
          </p>
        )}

        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2a4d45] disabled:opacity-60"
          >
            {saving ? 'Creating…' : 'Create resource'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/inventory/managing-director')}
            className="rounded-lg border border-[#1f3d36] px-4 py-2.5 text-sm text-[#1f3d36]"
          >
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
}
