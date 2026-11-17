'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { getAllDepartments, type DepartmentRecord } from '../../app/api/departmentsApi';
import { getVendors, type VendorOption } from '../../lib/requestReference';
import {
  RESOURCE_CATEGORIES,
  RESOURCE_CATEGORY_UNITS,
  RESOURCE_TYPES,
  type Resource,
} from '../../lib/inventory/types';

export type DialogMode = 'edit' | 'correction';
export type DialogValues = Record<string, string>;

const fieldClass = 'mt-1 block w-full rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm';
const TITLES: Record<DialogMode, string> = {
  edit: 'Edit resource',
  correction: 'Correct stock quantity',
};

function initialValues(mode: DialogMode, resource?: Resource): DialogValues {
  if (!resource) return {};
  if (mode === 'correction') {
    return { newQuantity: String(resource.total), reason: '' };
  }
  return {
    name: resource.name,
    type: resource.type,
    category: resource.category,
    unitOfMeasure: resource.unitOfMeasure,
    description: resource.description,
    quantity: String(resource.total),
    location: resource.location,
    reorderLevel: String(resource.reorderLevel),
    departmentId: resource.departmentId == null ? '' : String(resource.departmentId),
    preferredVendorId: resource.preferredVendorId == null ? '' : String(resource.preferredVendorId),
    active: String(resource.active),
  };
}

type Props = {
  mode: DialogMode;
  resource?: Resource;
  onClose: () => void;
  onSubmit: (values: DialogValues) => Promise<void>;
};

export default function ResourceDialog({ mode, resource, onClose, onSubmit }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<DialogValues>(() => initialValues(mode, resource));
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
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
    Promise.all([
      getAllDepartments(),
      getVendors(),
    ]).then(([departmentPage, vendorOptions]) => {
      if (active) {
        setDepartments(departmentPage);
        setVendors(vendorOptions);
      }
    }).catch(error => {
      if (active) setOptionsError(error instanceof Error ? error.message : 'Unable to load resource options.');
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
    for (const key of mode === 'edit' ? ['name', 'type', 'category', 'unitOfMeasure', 'quantity', 'reorderLevel'] : ['newQuantity']) {
      const value = values[key]?.trim();
      if (!value) {
        setFormError(`Enter ${key === 'newQuantity' ? 'a new quantity' : key}.`);
        return;
      }
      if (['quantity', 'reorderLevel', 'newQuantity'].includes(key) && (!Number.isInteger(Number(value)) || Number(value) < 0)) {
        setFormError(`${key === 'newQuantity' ? 'New quantity' : key} must be a whole number of 0 or more.`);
        return;
      }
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
        {optionsError && <p role="alert" className="mt-4 rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-3 py-2 text-sm text-[#7a3a24]">Could not load departments and vendors: {optionsError}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {mode === 'edit' ? <>
            {field('name', 'Resource name', values.name ?? '', value => setValues(current => ({ ...current, name: value })))}
            <label className="block text-sm font-medium">Type<select value={values.type} onChange={event => setValues(current => ({ ...current, type: event.target.value }))} className={fieldClass}>{RESOURCE_TYPES.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            <label className="block text-sm font-medium">Category<select value={values.category} onChange={event => setValues(current => ({ ...current, category: event.target.value, unitOfMeasure: '' }))} className={fieldClass}>{RESOURCE_CATEGORIES.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            <label className="block text-sm font-medium">Unit of measure<select value={values.unitOfMeasure} onChange={event => setValues(current => ({ ...current, unitOfMeasure: event.target.value }))} className={fieldClass}>{unitOptions.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            {field('quantity', 'Quantity', values.quantity ?? '', value => setValues(current => ({ ...current, quantity: value })), 'number')}
            {field('reorderLevel', 'Reorder level', values.reorderLevel ?? '', value => setValues(current => ({ ...current, reorderLevel: value })), 'number')}
            {field('location', 'Location', values.location ?? '', value => setValues(current => ({ ...current, location: value })))}
            <label className="block text-sm font-medium">Department<select value={values.departmentId ?? ''} onChange={event => setValues(current => ({ ...current, departmentId: event.target.value }))} className={fieldClass}><option value="">No department</option>{departments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
            <label className="block text-sm font-medium">Preferred vendor<select value={values.preferredVendorId ?? ''} onChange={event => setValues(current => ({ ...current, preferredVendorId: event.target.value }))} className={fieldClass}><option value="">No preferred vendor</option>{vendors.map(vendor => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}</select></label>
            <label className="block text-sm font-medium sm:col-span-2">Description<textarea rows={3} value={values.description ?? ''} onChange={event => setValues(current => ({ ...current, description: event.target.value }))} className={fieldClass} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.active === 'true'} onChange={event => setValues(current => ({ ...current, active: String(event.target.checked) }))} />Active</label>
          </> : <>
            {field('newQuantity', 'New quantity', values.newQuantity ?? '', value => setValues(current => ({ ...current, newQuantity: value })), 'number')}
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
