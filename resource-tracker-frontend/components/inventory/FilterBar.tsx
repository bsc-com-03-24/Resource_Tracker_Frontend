'use client';

import { useEffect, useState } from 'react';
import { RESOURCE_CATEGORIES, type ListParams } from '../../lib/inventory/types';

export type Change = Record<string, string | null>;

type Props = {
    filters: ListParams;
    departments: Array<{ id: number; name: string }>;
    showDepartment: boolean;
    onChange: (changes: Change, mode?: 'push' | 'replace') => void;
};

const field =
    'mt-1 block rounded-lg border border-[#b9b5aa] bg-white px-3 py-2 text-sm text-[#1f3d36] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1f3d36]';
const label = 'text-sm text-[#5f6b66]';

export default function FilterBar({ filters, departments, showDepartment, onChange }: Props) {
    const [text, setText] = useState(filters.q);

    // Wait for the user to stop typing, then write the search into the URL.
    useEffect(() => {
        if (text === filters.q) return;
        const t = setTimeout(() => onChange({ q: text || null }, 'replace'), 300);
        return () => clearTimeout(t);
    }, [text, filters.q, onChange]);

    const active =
        filters.q || filters.category || filters.department || filters.lowStock;

    function clearAll() {
        setText('');
        onChange({ q: null, category: null, department: null, lowStock: null });
    }

    return (
        <div className="mb-4 flex flex-wrap items-end gap-3">
            <div className="min-w-[240px] flex-1">
                <label htmlFor="search" className={label}>
                    Search by resource name
                </label>
                <input
                    id="search"
                    type="search"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="e.g. laptop"
                    className={`${field} w-full`}
                />
            </div>

            <div>
                <label htmlFor="category" className={label}>
                    Category
                </label>
                <select
                    id="category"
                    value={filters.category}
                    onChange={(e) => onChange({ category: e.target.value || null })}
                    className={field}
                >
                    <option value="">All categories</option>
                    {RESOURCE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
            </div>

            {showDepartment && (
                <div>
                    <label htmlFor="department" className={label}>
                        Department
                    </label>
                    <select
                        id="department"
                        value={filters.department}
                        onChange={(e) => onChange({ department: e.target.value || null })}
                        className={field}
                    >
                        <option value="">All departments</option>
                        {departments.map((department) => (
                            <option key={department.id} value={department.id}>
                                {department.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <label className="flex items-center gap-2 py-2 text-sm text-[#1f3d36]">
                <input
                    type="checkbox"
                    checked={filters.lowStock}
                    onChange={(e) => onChange({ lowStock: e.target.checked ? 'true' : null })}
                    className="size-4 accent-[#1f3d36]"
                />
                Low stock only
            </label>

            {active && (
                <button
                    type="button"
                    onClick={clearAll}
                    className="rounded-lg px-3 py-2 text-sm text-[#5f6b66] underline hover:text-[#1f3d36]"
                >
                    Clear filters
                </button>
            )}
        </div>
    );
}
