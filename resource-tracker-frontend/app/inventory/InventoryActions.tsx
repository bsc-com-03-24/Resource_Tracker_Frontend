'use client';

import { useState } from 'react';
import {
    addResource,
    allocateResource,
    editResource,
    recordReturn,
} from '../../lib/inventory/api';
import { can, type InventoryAction } from '../../lib/inventory/permissions';
import type { Resource, ResourceInput } from '../../lib/inventory/types';
import type { SessionUser } from '../../lib/useCurrentUser';
import ResourceDialog, { type DialogMode, type DialogValues } from './ResourceDialog';

type ButtonDef = {
    mode: DialogMode;
    label: string;
    action: InventoryAction;
    forResource: boolean;
};

const BUTTONS: ButtonDef[] = [
    { mode: 'allocate', label: 'Allocate resource', action: 'allocate', forResource: true },
    { mode: 'return', label: 'Record return', action: 'recordReturn', forResource: true },
    { mode: 'edit', label: 'Edit details', action: 'editResource', forResource: true },
    { mode: 'add', label: 'Add resource', action: 'addResource', forResource: false },
];

type Props = {
    user: SessionUser;
    resource?: Resource;
    onDone: (message: string, saved: Resource) => void;
};

export default function InventoryActions({ user, resource, onDone }: Props) {
    const [mode, setMode] = useState<DialogMode | null>(null);

    // Only the actions this role is allowed to take are shown.
    // The server still checks every request.
    const buttons = BUTTONS.filter(
        (b) => can(user.role, b.action) && b.forResource === (resource !== undefined)
    );

    async function perform(current: DialogMode, values: DialogValues) {
        const n = (key: string) => Number(values[key]);
        const text = (key: string) => (values[key] ?? '').trim();

        if (current === 'add' || current === 'edit') {
            const input: ResourceInput = {
                name: text('name'),
                category: text('category'),
                manufacturer: text('manufacturer'),
                batchNumber: text('batchNumber'),
                department: text('department'),
                total: n('total'),
                reorderLevel: n('reorderLevel'),
            };
            if (current === 'edit' && resource) {
                const saved = await editResource(resource.id, input, user);
                return { saved, message: `${saved.name} was updated.` };
            }
            const saved = await addResource(input, user);
            return { saved, message: `${saved.name} was added to the inventory.` };
        }

        if (!resource) throw new Error('No resource selected.');
        const input = { quantity: n('quantity'), party: text('party') };
        if (current === 'allocate') {
            const saved = await allocateResource(resource.id, input, user);
            return { saved, message: `${input.quantity} allocated. ${saved.name} now has ${saved.available} available.` };
        }
        const saved = await recordReturn(resource.id, input, user);
        return { saved, message: `${input.quantity} returned. ${saved.name} now has ${saved.available} available.` };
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
                        {b.label}
                    </button>
                ))}
            </div>
            {mode && (
                <ResourceDialog
                    key={mode}
                    mode={mode}
                    resource={resource}
                    onClose={() => setMode(null)}
                    onSubmit={handleSubmit}
                />
            )}
        </>
    );
}
