'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { addResource } from '@/lib/inventory/api';
import { getDepartments } from '@/app/api/departmentsApi';
import { getVendors, type VendorOption } from '@/lib/requestReference';
import {
  isResourceCategory,
  isResourceType,
  isUnitAllowedForCategory,
  isUnitOfMeasure,
  RESOURCE_CATEGORIES,
  RESOURCE_CATEGORY_UNITS,
  RESOURCE_TYPES,
  type CreateResourceInput,
} from '@/lib/inventory/types';

const fieldClass =
  'mt-1 block w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1f3d36]';

export default function CreateResourceForm() {
  const router = useRouter();
  const { user, loading } = useCurrentUser();
  const [values, setValues] = useState({
    name: '',
    type: '',
    category: '',
    unitOfMeasure: '',
    quantity: '',
    description: '',
    location: '',
    reorderLevel: '',
    preferredVendorId: '',
    departmentId: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdName, setCreatedName] = useState('');
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [vendorsError, setVendorsError] = useState('');
  const [departments, setDepartments] = useState<Array<{ id: number; name: string }>>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [departmentsError, setDepartmentsError] = useState('');

  const category = isResourceCategory(values.category) ? values.category : null;
  const unitOptions = category ? RESOURCE_CATEGORY_UNITS[category] : [];
  const isExternal = values.type === 'EXTERNAL';

  useEffect(() => {
    if (user?.role !== 'managing_director' || values.type !== 'INTERNAL') return;
    let active = true;
    setDepartmentsLoading(true);
    setDepartmentsError('');
    getDepartments({ page: 0, size: 100, active: true })
      .then((result) => {
        if (active) {
          setDepartments(
            result.content.map(({ id, name }) => ({ id, name }))
          );
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setDepartmentsError(
            cause instanceof Error ? cause.message : 'Unable to load departments.'
          );
        }
      })
      .finally(() => {
        if (active) setDepartmentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.role, values.type]);

  useEffect(() => {
    if (!isExternal) return;
    let active = true;
    setVendorsLoading(true);
    setVendorsError('');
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
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === 'category' ? { unitOfMeasure: '' } : {}),
      ...(name === 'type'
        ? {
            preferredVendorId: value === 'EXTERNAL' ? current.preferredVendorId : '',
            departmentId: value === 'INTERNAL' ? current.departmentId : '',
          }
        : {}),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (user?.role !== 'managing_director') {
      setError('Only managing directors can create resources.');
      return;
    }

    const departmentId = values.departmentId === '' ? undefined : Number(values.departmentId);
    if (
      values.type === 'INTERNAL' &&
      (!departmentId || !Number.isInteger(departmentId) || departmentId < 1)
    ) {
      setError('Choose a department for the internal resource.');
      return;
    }

    const name = values.name.trim();
    if (!name) {
      setError('Enter a resource name.');
      return;
    }

    const quantity = values.quantity === '' ? undefined : Number(values.quantity);
    const reorderLevel = values.reorderLevel === '' ? undefined : Number(values.reorderLevel);
    const preferredVendorId = isExternal && values.preferredVendorId !== ''
      ? Number(values.preferredVendorId)
      : undefined;

    if (
      !isResourceType(values.type) ||
      !isResourceCategory(values.category) ||
      !isUnitOfMeasure(values.unitOfMeasure) ||
      !isUnitAllowedForCategory(values.category, values.unitOfMeasure)
    ) {
      setError('Choose a resource type, category, and valid unit of measure.');
      return;
    }

    if (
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
      category: values.category,
      unitOfMeasure: values.unitOfMeasure,
      quantity,
      description: values.description.trim() || undefined,
      location: values.location.trim() || undefined,
      reorderLevel,
      preferredVendorId,
      departmentId,
    };

    setSaving(true);
    try {
      const saved = await addResource(input, user);
      setCreatedName(saved.name);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create the resource.');
    } finally {
      setSaving(false);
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

  if (createdName) {
    return (
      <main className="mx-auto w-full space-y-4 p-6">
        <h1 className="text-2xl font-semibold">Resource created</h1>
        <p role="status" className="text-sm text-[#5f6b66]">
          {createdName} was added to the inventory.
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
              : 'Create an internal resource for a selected department.'}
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

        <label className="text-sm font-medium">
          Quantity
          <input
            type="number"
            min="0"
            step="1"
            value={values.quantity}
            onChange={(event) => updateValue('quantity', event.target.value)}
            className={fieldClass}
          />
        </label>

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

        {values.type === 'INTERNAL' && (
          <label className="text-sm font-medium">
            Department
            <select
              required
              value={values.departmentId}
              disabled={departmentsLoading || Boolean(departmentsError)}
              onChange={(event) => updateValue('departmentId', event.target.value)}
              className={fieldClass}
            >
              <option value="">
                {departmentsLoading
                  ? 'Loading departments…'
                  : departmentsError
                    ? 'Departments unavailable'
                    : 'Select department'}
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
            {departmentsError && (
              <span role="alert" className="mt-1 block text-xs text-[#7a3a24]">
                Could not load departments: {departmentsError}
              </span>
            )}
          </label>
        )}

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
