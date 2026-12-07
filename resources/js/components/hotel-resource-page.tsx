import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

export type ResourceField = {
    name: string;
    label: string;
    type?: 'text' | 'email' | 'tel' | 'number' | 'date' | 'datetime-local' | 'textarea';
    required?: boolean;
    options?: { value: string; label: string }[];
};

export type ResourceRecord = {
    id: number;
    [key: string]: unknown;
};

export type ResourcePaginator = {
    data: ResourceRecord[];
    links?: { url: string | null; label: string; active: boolean }[];
};

type Props = {
    title: string;
    resourcePath: string;
    mode: 'index' | 'create';
    records?: ResourcePaginator;
    fields: ResourceField[];
    updateFields?: ResourceField[];
    columns: { key: string; label: string }[];
    success?: string;
};

const navigation = [
    { title: 'Overview', href: '/dashboard' },
    { title: 'Guests', href: '/guests' },
    { title: 'Reservations', href: '/reservations' },
    { title: 'Rooms', href: '/rooms' },
    { title: 'Room types', href: '/room-types' },
    { title: 'Billing receipts', href: '/billing-receipts' },
];

function getCellValue(record: ResourceRecord, key: string): string {
    let value: unknown = record;

    for (const part of key.split('.')) {
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
            return '—';
        }

        value = (value as Record<string, unknown>)[part];
    }

    return value === null || value === undefined || value === '' ? '—' : String(value);
}

function createFormData(fields: ResourceField[], item?: ResourceRecord): Record<string, string> {
    return fields.reduce<Record<string, string>>((data, field) => {
        const value = item?.[field.name];
        data[field.name] = value === null || value === undefined ? '' : String(value);

        if (field.type === 'datetime-local' && data[field.name]) {
            data[field.name] = data[field.name].replace(' ', 'T').slice(0, 16);
        }

        return data;
    }, {});
}

function ResourceForm({
    fields,
    item,
    resourcePath,
    title,
    onCancel,
}: {
    fields: ResourceField[];
    item?: ResourceRecord;
    resourcePath: string;
    title: string;
    onCancel: () => void;
}) {
    const form = useForm<Record<string, string>>(createFormData(fields, item));

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (item) {
            form.put(`${resourcePath}/${item.id}`);
            return;
        }

        form.post(resourcePath);
    }

    return (
        <form onSubmit={submit} className="bg-card space-y-5 rounded-xl border p-5">
            <h2 className="text-lg font-semibold">{title}</h2>
            {fields.map((field) => (
                <div className="grid gap-2" key={field.name}>
                    <Label htmlFor={`field-${field.name}`}>{field.label}</Label>
                    {field.options ? (
                        <select
                            id={`field-${field.name}`}
                            value={form.data[field.name] ?? ''}
                            required={field.required !== false}
                            onChange={(event) => form.setData(field.name, event.target.value)}
                            className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-md border px-3 text-sm focus-visible:ring-2"
                        >
                            <option value="">Select {field.label.toLowerCase()}</option>
                            {field.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    ) : field.type === 'textarea' ? (
                        <textarea
                            id={`field-${field.name}`}
                            value={form.data[field.name] ?? ''}
                            required={field.required !== false}
                            onChange={(event) => form.setData(field.name, event.target.value)}
                            className="border-input bg-background min-h-24 w-full rounded-md border px-3 py-2 text-sm"
                        />
                    ) : (
                        <Input
                            id={`field-${field.name}`}
                            type={field.type ?? 'text'}
                            value={form.data[field.name] ?? ''}
                            required={field.required !== false}
                            min={field.type === 'number' ? '0.01' : undefined}
                            step={field.type === 'number' ? '0.01' : undefined}
                            onChange={(event) => form.setData(field.name, event.target.value)}
                        />
                    )}
                    {form.errors[field.name] && <p className="text-destructive text-sm">{form.errors[field.name]}</p>}
                </div>
            ))}

            <div className="flex gap-2">
                <Button type="submit" disabled={form.processing}>
                    {form.processing ? 'Saving…' : item ? 'Save changes' : 'Create'}
                </Button>
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

export default function HotelResourcePage({ title, resourcePath, mode, records, fields, updateFields, columns, success }: Props) {
    const [editing, setEditing] = useState<ResourceRecord>();
    const isCreating = mode === 'create';
    const activeFields = editing ? (updateFields ?? fields) : fields;
    const breadcrumbs = [{ title, href: resourcePath }];

    function cancelForm() {
        if (isCreating) {
            router.visit(resourcePath);
            return;
        }

        setEditing(undefined);
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={title} />
            <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
                <nav className="flex flex-wrap gap-2 border-b pb-4 text-sm">
                    {navigation.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2"
                        >
                            {item.title}
                        </Link>
                    ))}
                </nav>

                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold">{isCreating ? `Create ${title.toLowerCase().replace(/s$/, '')}` : title}</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Manage {title.toLowerCase()}.</p>
                    </div>
                    {!isCreating && !editing && (
                        <Link
                            href={`${resourcePath}/create`}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center rounded-md px-4 text-sm font-medium"
                        >
                            Create
                        </Link>
                    )}
                </header>

                {success && (
                    <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                        {success}
                    </p>
                )}

                {(isCreating || editing) && (
                    <ResourceForm
                        key={editing?.id ?? 'create'}
                        fields={activeFields}
                        item={editing}
                        resourcePath={resourcePath}
                        title={editing ? `Edit ${title.toLowerCase().replace(/s$/, '')}` : `New ${title.toLowerCase().replace(/s$/, '')}`}
                        onCancel={cancelForm}
                    />
                )}

                {!isCreating && (
                    <section className="bg-card overflow-x-auto rounded-xl border">
                        <table className="w-full min-w-[640px] text-left text-sm">
                            <thead className="bg-muted/50 border-b">
                                <tr>
                                    {columns.map((column) => (
                                        <th key={column.key} className="px-4 py-3 font-medium">
                                            {column.label}
                                        </th>
                                    ))}
                                    <th className="px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(records?.data ?? []).map((record) => (
                                    <tr key={record.id} className="border-b last:border-0">
                                        {columns.map((column) => (
                                            <td key={column.key} className="px-4 py-3">
                                                {getCellValue(record, column.key)}
                                            </td>
                                        ))}
                                        <td className="px-4 py-3">
                                            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(record)}>
                                                Edit
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                {!records?.data.length && (
                                    <tr>
                                        <td colSpan={columns.length + 1} className="text-muted-foreground px-4 py-8 text-center">
                                            No records found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </section>
                )}

                {!isCreating && records?.links && (
                    <nav aria-label="Pagination" className="flex flex-wrap gap-2">
                        {records.links.map((link, index) =>
                            link.url ? (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url}
                                    className={`rounded-md border px-3 py-2 text-sm ${link.active ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
                                >
                                    {link.label.replace('&laquo;', '‹').replace('&raquo;', '›')}
                                </Link>
                            ) : (
                                <span key={`${link.label}-${index}`} className="text-muted-foreground rounded-md border px-3 py-2 text-sm">
                                    {link.label.replace('&laquo;', '‹').replace('&raquo;', '›')}
                                </span>
                            ),
                        )}
                    </nav>
                )}
            </main>
        </AppLayout>
    );
}
