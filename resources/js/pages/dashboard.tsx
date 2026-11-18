import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    BedDouble,
    CalendarDays,
    Check,
    ChevronDown,
    CircleAlert,
    CircleDollarSign,
    ClipboardList,
    DoorOpen,
    LoaderCircle,
    Plus,
    RefreshCw,
    Search,
    Sparkles,
    Users,
    Wallet,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

type Guest = {
    id: number;
    name: string;
    email: string;
    phone: string;
    reservations?: Reservation[];
};

type RoomType = {
    id: number;
    name: string;
    description: string | null;
    night_rate: string;
    rooms_count?: number;
};

type Room = {
    id: number;
    room_number: string;
    status: string;
    room_type_id: number;
    room_type?: RoomType;
};

type Receipt = {
    id: number;
    reservation_id: number;
    payment_method: string;
    amount_paid: string;
    paid_at: string;
    reservation?: Reservation;
};

type Reservation = {
    id: number;
    guest_id: number;
    room_id: number;
    check_in_date: string;
    check_out_date: string;
    total_nights: number;
    total_cost: string;
    status: string;
    guest?: Guest;
    room?: Room;
    billing_receipt?: Receipt | null;
};

type Page<T> = {
    data: T[];
    meta?: { total: number };
};

type DataSet = {
    guests: Guest[];
    rooms: Room[];
    roomTypes: RoomType[];
    reservations: Reservation[];
    receipts: Receipt[];
    counts: Record<Section, number>;
    options: {
        guests: Guest[];
        rooms: Room[];
        roomTypes: RoomType[];
        reservations: Reservation[];
    };
};

type Section = 'overview' | 'reservations' | 'rooms' | 'guests' | 'billing' | 'room-types';
type Entity = Exclude<Section, 'overview'>;
type FormRecord = Guest | RoomType | Room | Reservation | Receipt;
type FormState = { entity: Entity; item?: FormRecord };
type FieldOption = { value: string; label: string };
type Field = { name: string; label: string; type?: string; options?: FieldOption[]; placeholder?: string };

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Hotel overview', href: '/dashboard' }];

const sectionInfo: Record<Section, { label: string; singular: string; description: string; icon: typeof CalendarDays }> = {
    overview: { label: 'Overview', singular: 'Overview', description: 'Today at a glance', icon: Sparkles },
    reservations: { label: 'Reservations', singular: 'reservation', description: 'Manage bookings and guest stays', icon: CalendarDays },
    rooms: { label: 'Rooms', singular: 'room', description: 'Manage room availability and assignments', icon: DoorOpen },
    guests: { label: 'Guests', singular: 'guest', description: 'Your guest directory and contact details', icon: Users },
    billing: { label: 'Billing', singular: 'payment', description: 'Receipts and reservation payments', icon: Wallet },
    'room-types': { label: 'Room types', singular: 'room type', description: 'Manage room categories and nightly rates', icon: BedDouble },
};

const emptyData: DataSet = {
    guests: [],
    rooms: [],
    roomTypes: [],
    reservations: [],
    receipts: [],
    counts: { overview: 0, reservations: 0, rooms: 0, guests: 0, billing: 0, 'room-types': 0 },
    options: { guests: [], rooms: [], roomTypes: [], reservations: [] },
};

function csrfToken(): string {
    const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='));
    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : '';
}

async function requestJson<T>(url: string, method = 'GET', body?: Record<string, unknown>): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body) {
        headers['Content-Type'] = 'application/json';
        const token = csrfToken();
        if (token) headers['X-XSRF-TOKEN'] = token;
    }

    const response = await fetch(url, {
        method,
        headers,
        credentials: 'same-origin',
        body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        const errors = result.errors as Record<string, string[]> | undefined;
        const firstError = errors ? Object.values(errors).flat()[0] : undefined;
        throw new Error(firstError ?? result.message ?? `Request failed (${response.status}).`);
    }

    return result as T;
}

function money(value: string | number | undefined): string {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(Number(value ?? 0));
}

function formatDate(value: string | undefined): string {
    if (!value) return '—';
    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    return new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

function statusStyle(status: string): string {
    const styles: Record<string, string> = {
        available: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        confirmed: 'border-blue-200 bg-blue-50 text-blue-700',
        checked_in: 'border-violet-200 bg-violet-50 text-violet-700',
        checked_out: 'border-slate-200 bg-slate-100 text-slate-600',
        cancelled: 'border-rose-200 bg-rose-50 text-rose-700',
        occupied: 'border-amber-200 bg-amber-50 text-amber-700',
        maintenance: 'border-orange-200 bg-orange-50 text-orange-700',
    };
    return styles[status] ?? 'border-slate-200 bg-slate-100 text-slate-600';
}

function readableStatus(value: string): string {
    return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({ status }: { status: string }) {
    return (
        <Badge variant="outline" className={`rounded-full px-2.5 py-1 font-medium ${statusStyle(status)}`}>
            {readableStatus(status)}
        </Badge>
    );
}

function getFields(entity: Entity, data: DataSet): Field[] {
    switch (entity) {
        case 'guests':
            return [
                { name: 'name', label: 'Full name', placeholder: 'e.g. Alex Santos' },
                { name: 'email', label: 'Email address', type: 'email', placeholder: 'alex@example.com' },
                { name: 'phone', label: 'Phone number', type: 'tel', placeholder: '+63 917 123 4567' },
            ];
        case 'room-types':
            return [
                { name: 'name', label: 'Room type name', placeholder: 'e.g. Deluxe King' },
                { name: 'description', label: 'Description', placeholder: 'A short description' },
                { name: 'night_rate', label: 'Nightly rate (PHP)', type: 'number', placeholder: '2500' },
            ];
        case 'rooms':
            return [
                {
                    name: 'room_type_id',
                    label: 'Room type',
                    options: data.options.roomTypes.map((type) => ({
                        value: String(type.id),
                        label: `${type.name} · ${money(type.night_rate)}/night`,
                    })),
                },
                { name: 'room_number', label: 'Room number', placeholder: 'e.g. 204' },
                {
                    name: 'status',
                    label: 'Status',
                    options: ['available', 'occupied', 'maintenance'].map((status) => ({ value: status, label: readableStatus(status) })),
                },
            ];
        case 'reservations':
            return [
                {
                    name: 'guest_id',
                    label: 'Guest',
                    options: data.options.guests.map((guest) => ({ value: String(guest.id), label: `${guest.name} · ${guest.email}` })),
                },
                {
                    name: 'room_id',
                    label: 'Room',
                    options: data.options.rooms.map((room) => ({
                        value: String(room.id),
                        label: `Room ${room.room_number} · ${room.room_type?.name ?? 'Room'} · ${money(room.room_type?.night_rate)}/night`,
                    })),
                },
                { name: 'check_in_date', label: 'Check-in', type: 'date' },
                { name: 'check_out_date', label: 'Check-out', type: 'date' },
                {
                    name: 'status',
                    label: 'Reservation status',
                    options: ['confirmed', 'checked_in', 'checked_out', 'cancelled'].map((status) => ({
                        value: status,
                        label: readableStatus(status),
                    })),
                },
            ];
        case 'billing':
            return [
                {
                    name: 'reservation_id',
                    label: 'Reservation',
                    options: data.options.reservations.map((reservation) => ({
                        value: String(reservation.id),
                        label: `#${reservation.id} · ${reservation.guest?.name ?? 'Guest'} · Room ${reservation.room?.room_number ?? ''} · ${money(reservation.total_cost)}`,
                    })),
                },
                { name: 'payment_method', label: 'Payment method', placeholder: 'Cash, card, bank transfer...' },
                { name: 'amount_paid', label: 'Amount paid (PHP)', type: 'number', placeholder: '0.00' },
                { name: 'paid_at', label: 'Payment date', type: 'datetime-local' },
            ];
    }
}

function initialFormValues(entity: Entity, item?: FormRecord): Record<string, string> {
    if (entity === 'guests') {
        const guest = item as Guest | undefined;
        return { name: guest?.name ?? '', email: guest?.email ?? '', phone: guest?.phone ?? '' };
    }
    if (entity === 'room-types') {
        const roomType = item as RoomType | undefined;
        return { name: roomType?.name ?? '', description: roomType?.description ?? '', night_rate: roomType?.night_rate ?? '' };
    }
    if (entity === 'rooms') {
        const room = item as Room | undefined;
        return { room_type_id: String(room?.room_type_id ?? ''), room_number: room?.room_number ?? '', status: room?.status ?? 'available' };
    }
    if (entity === 'reservations') {
        const reservation = item as Reservation | undefined;
        return {
            guest_id: String(reservation?.guest_id ?? ''),
            room_id: String(reservation?.room_id ?? ''),
            check_in_date: reservation?.check_in_date?.slice(0, 10) ?? '',
            check_out_date: reservation?.check_out_date?.slice(0, 10) ?? '',
            status: reservation?.status ?? 'confirmed',
        };
    }
    const receipt = item as Receipt | undefined;
    return {
        reservation_id: String(receipt?.reservation_id ?? ''),
        payment_method: receipt?.payment_method ?? '',
        amount_paid: receipt?.amount_paid ?? '',
        paid_at: receipt?.paid_at?.replace(' ', 'T').slice(0, 16) ?? new Date().toISOString().slice(0, 16),
    };
}

function ManagementForm({
    form,
    data,
    onClose,
    onSaved,
}: {
    form: FormState;
    data: DataSet;
    onClose: () => void;
    onSaved: (message: string) => void;
}) {
    const fields = getFields(form.entity, data).filter((field) => !(form.entity === 'billing' && field.name === 'reservation_id' && form.item));
    const [values, setValues] = useState(() => initialFormValues(form.entity, form.item));
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const editing = Boolean(form.item);
    const title = `${editing ? 'Edit' : 'Add'} ${sectionInfo[form.entity].singular}`;

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError('');

        const payload: Record<string, unknown> = { ...values };
        if (form.entity === 'room-types' && payload.description === '') payload.description = null;
        if (form.entity === 'billing' && payload.paid_at === '') payload.paid_at = null;
        if (form.entity === 'rooms') payload.room_type_id = Number(payload.room_type_id);
        if (form.entity === 'reservations') {
            payload.guest_id = Number(payload.guest_id);
            payload.room_id = Number(payload.room_id);
        }
        if (form.entity === 'billing' && !editing) {
            payload.reservation_id = Number(payload.reservation_id);
        }

        try {
            const endpoint = form.entity === 'billing' ? 'billing-receipts' : form.entity;
            const url = editing ? `/${endpoint}/${form.item?.id}` : `/${endpoint}`;
            await requestJson(url, editing ? 'PUT' : 'POST', payload);
            onSaved(`${sectionInfo[form.entity].singular} ${editing ? 'updated' : 'created'} successfully.`);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
                <DialogTitle className="font-serif text-2xl">{title}</DialogTitle>
                <DialogDescription>Enter the details below. Fields marked by the form are required.</DialogDescription>
            </DialogHeader>
            <form className="space-y-5 pt-2" onSubmit={submit}>
                {fields.map((field) => (
                    <div className="space-y-2" key={field.name}>
                        <Label htmlFor={`field-${field.name}`}>{field.label}</Label>
                        {field.options ? (
                            <div className="relative">
                                <select
                                    id={`field-${field.name}`}
                                    required
                                    value={values[field.name] ?? ''}
                                    onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                                    className="border-input bg-background focus-visible:ring-ring h-10 w-full appearance-none rounded-md border px-3 pr-9 text-sm shadow-xs outline-none focus-visible:ring-2 disabled:opacity-50"
                                    disabled={field.options.length === 0}
                                >
                                    <option value="">
                                        {field.options.length ? `Choose ${field.label.toLowerCase()}` : 'No options available yet'}
                                    </option>
                                    {field.options.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="text-muted-foreground pointer-events-none absolute top-3 right-3 size-4" />
                            </div>
                        ) : (
                            <Input
                                id={`field-${field.name}`}
                                type={field.type ?? 'text'}
                                placeholder={field.placeholder}
                                required={field.name !== 'description'}
                                min={field.type === 'number' ? '0.01' : undefined}
                                step={field.type === 'number' ? '0.01' : undefined}
                                value={values[field.name] ?? ''}
                                onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                            />
                        )}
                    </div>
                ))}
                {form.entity === 'reservations' && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        Nights and total cost are calculated from the selected room rate and stay dates.
                    </p>
                )}
                {error && (
                    <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
                        {error}
                    </p>
                )}
                <DialogFooter className="gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={saving || fields.some((field) => field.options && field.options.length === 0)}>
                        {saving ? <LoaderCircle className="animate-spin" /> : <Check />}
                        {saving ? 'Saving…' : editing ? 'Save changes' : `Create ${sectionInfo[form.entity].singular}`}
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
    );
}

export default function Dashboard() {
    const [activeSection, setActiveSection] = useState<Section>('overview');
    const [data, setData] = useState<DataSet>(emptyData);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [query, setQuery] = useState('');
    const [form, setForm] = useState<FormState | null>(null);
    const [notice, setNotice] = useState('');

    const loadData = useCallback(async () => {
        setLoadError('');
        try {
            const [guestPage, roomPage, roomTypePage, reservationPage, receiptPage, reservationChoices, roomChoices, receiptChoices] =
                await Promise.all([
                    requestJson<Page<Guest>>('/guests'),
                    requestJson<Page<Room>>('/rooms'),
                    requestJson<Page<RoomType>>('/room-types'),
                    requestJson<Page<Reservation>>('/reservations'),
                    requestJson<Page<Receipt>>('/billing-receipts'),
                    requestJson<{ guests: Guest[]; rooms: Room[] }>('/reservations/create'),
                    requestJson<{ room_types: RoomType[] }>('/rooms/create'),
                    requestJson<{ reservations: Reservation[] }>('/billing-receipts/create'),
                ]);
            setData({
                guests: guestPage.data,
                rooms: roomPage.data,
                roomTypes: roomTypePage.data,
                reservations: reservationPage.data,
                receipts: receiptPage.data,
                counts: {
                    overview: 0,
                    guests: guestPage.meta?.total ?? guestPage.data.length,
                    rooms: roomPage.meta?.total ?? roomPage.data.length,
                    'room-types': roomTypePage.meta?.total ?? roomTypePage.data.length,
                    reservations: reservationPage.meta?.total ?? reservationPage.data.length,
                    billing: receiptPage.meta?.total ?? receiptPage.data.length,
                },
                options: {
                    guests: reservationChoices.guests,
                    rooms: reservationChoices.rooms,
                    roomTypes: roomChoices.room_types,
                    reservations: receiptChoices.reservations,
                },
            });
        } catch (caught) {
            setLoadError(caught instanceof Error ? caught.message : 'Could not load hotel data.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(''), 3500);
        return () => window.clearTimeout(timer);
    }, [notice]);

    const roomCounts = useMemo(
        () => ({
            available: data.rooms.filter((room) => room.status === 'available').length,
            occupied: data.rooms.filter((room) => room.status === 'occupied').length,
            maintenance: data.rooms.filter((room) => room.status === 'maintenance').length,
        }),
        [data.rooms],
    );
    const filteredGuests = useMemo(() => {
        const value = query.toLowerCase();
        return data.guests.filter((guest) => `${guest.name} ${guest.email} ${guest.phone}`.toLowerCase().includes(value));
    }, [data.guests, query]);
    const filteredRooms = useMemo(() => {
        const value = query.toLowerCase();
        return data.rooms.filter((room) => `${room.room_number} ${room.status} ${room.room_type?.name ?? ''}`.toLowerCase().includes(value));
    }, [data.rooms, query]);
    const filteredReservations = useMemo(() => {
        const value = query.toLowerCase();
        return data.reservations.filter((reservation) =>
            `#${reservation.id} ${reservation.guest?.name ?? ''} ${reservation.room?.room_number ?? ''} ${reservation.status}`
                .toLowerCase()
                .includes(value),
        );
    }, [data.reservations, query]);
    const filteredReceipts = useMemo(() => {
        const value = query.toLowerCase();
        return data.receipts.filter((receipt) =>
            `#${receipt.id} #${receipt.reservation_id} ${receipt.payment_method} ${receipt.reservation?.guest?.name ?? ''}`
                .toLowerCase()
                .includes(value),
        );
    }, [data.receipts, query]);
    const filteredRoomTypes = useMemo(() => {
        const value = query.toLowerCase();
        return data.roomTypes.filter((type) => `${type.name} ${type.description ?? ''}`.toLowerCase().includes(value));
    }, [data.roomTypes, query]);

    async function onSaved(message: string) {
        setForm(null);
        setNotice(message);
        await loadData();
    }

    function openCreate(entity: Entity) {
        setForm({ entity });
    }

    function openRoomCreate() {
        if (!data.options.roomTypes.length) {
            setActiveSection('room-types');
            setQuery('');
            setNotice('Create a room type first, then add a room.');
            return;
        }

        openCreate('rooms');
    }

    function openEdit(entity: Entity, item: FormRecord) {
        setForm({ entity, item });
    }

    const allReservationsValue = data.reservations.reduce((total, reservation) => total + Number(reservation.total_cost), 0);
    const collectedValue = data.receipts.reduce((total, receipt) => total + Number(receipt.amount_paid), 0);
    const activeReservations = data.reservations.filter((reservation) => ['confirmed', 'checked_in'].includes(reservation.status)).length;
    const todayLabel = new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const availableRoomPercent = data.rooms.length ? Math.round((roomCounts.available / data.rooms.length) * 100) : 0;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Hotel overview" />
            <div className="min-h-full bg-[linear-gradient(180deg,#f1f7f4_0%,#f8faf9_260px,#f8fafc_100%)]">
                <div className="mx-auto max-w-[1440px] space-y-7 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
                    <header className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#123c32] via-[#145342] to-[#1d7355] p-6 text-white shadow-[0_20px_60px_-28px_rgba(16,91,67,0.65)] sm:p-8 lg:p-10">
                        <div
                            aria-hidden="true"
                            className="absolute -top-32 -right-20 -z-10 size-[26rem] rounded-full border border-white/10 bg-white/[0.04]"
                        />
                        <div aria-hidden="true" className="absolute -right-8 -bottom-48 -z-10 size-[25rem] rounded-full bg-emerald-300/10 blur-3xl" />
                        <div aria-hidden="true" className="absolute top-0 right-[28%] -z-10 h-full w-px rotate-[24deg] bg-white/[0.06]" />
                        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
                            <div className="max-w-2xl">
                                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-emerald-100 uppercase backdrop-blur">
                                    <Sparkles className="size-3.5 text-amber-200" />
                                    Hotel operations
                                </div>
                                <h1 className="font-serif text-3xl leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                                    {greeting}, <span className="text-emerald-200">welcome back.</span>
                                </h1>
                                <p className="mt-3 max-w-lg text-sm leading-6 text-emerald-50/75 sm:text-base">
                                    Everything you need to make every guest feel at home, all in one place.
                                </p>
                            </div>
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-end lg:min-w-[390px] lg:justify-end">
                                <div className="min-w-[210px] rounded-2xl border border-white/15 bg-black/10 p-4 backdrop-blur-sm">
                                    <div className="flex items-center justify-between text-xs text-emerald-50/75">
                                        <span>Rooms ready</span>
                                        <span>{availableRoomPercent}%</span>
                                    </div>
                                    <div className="mt-2 flex items-end justify-between gap-3">
                                        <div>
                                            <span className="font-serif text-3xl text-white">{roomCounts.available}</span>
                                            <span className="ml-1.5 text-sm text-emerald-50/60">of {data.counts.rooms} rooms</span>
                                        </div>
                                        <DoorOpen className="mb-1 size-5 text-emerald-200" />
                                    </div>
                                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                                        <div
                                            className="h-full rounded-full bg-emerald-200 transition-[width] duration-700"
                                            style={{ width: `${availableRoomPercent}%` }}
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <div className="mr-1 flex items-center gap-2 text-sm text-emerald-50/75">
                                        <CalendarDays className="size-4 text-emerald-200" />
                                        {todayLabel}
                                    </div>
                                    <Button
                                        variant="outline"
                                        onClick={() => openCreate('guests')}
                                        className="h-11 rounded-xl border-white/30 bg-transparent px-4 font-semibold text-white hover:bg-white/10 hover:text-white"
                                    >
                                        <Plus /> Add guest
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={openRoomCreate}
                                        className="h-11 rounded-xl border-white/30 bg-transparent px-4 font-semibold text-white hover:bg-white/10 hover:text-white"
                                    >
                                        <Plus /> Add room
                                    </Button>
                                    <Button
                                        onClick={() => openCreate('reservations')}
                                        className="h-11 rounded-xl bg-white px-5 font-semibold text-emerald-900 shadow-sm hover:bg-emerald-50"
                                    >
                                        <Plus /> New reservation
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </header>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <MetricCard
                            title="Total rooms"
                            value={String(data.counts.rooms)}
                            detail={`${roomCounts.available} available right now`}
                            icon={DoorOpen}
                            tint="emerald"
                        />
                        <MetricCard
                            title="Active reservations"
                            value={String(activeReservations)}
                            detail={`${data.counts.reservations} total bookings`}
                            icon={CalendarDays}
                            tint="blue"
                        />
                        <MetricCard
                            title="Guests"
                            value={String(data.counts.guests)}
                            detail="Registered in your directory"
                            icon={Users}
                            tint="violet"
                        />
                        <MetricCard
                            title="Payments collected"
                            value={money(collectedValue)}
                            detail={`${data.counts.billing} receipts recorded`}
                            icon={Wallet}
                            tint="amber"
                        />
                    </div>

                    <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between">
                        <div className="flex items-center gap-3">
                            <span className="rounded-2xl bg-emerald-100 p-3 text-emerald-800 ring-1 ring-emerald-900/5">
                                {(() => {
                                    const SectionIcon = sectionInfo[activeSection].icon;
                                    return <SectionIcon className="size-5" />;
                                })()}
                            </span>
                            <div>
                                <h2 className="font-serif text-2xl tracking-tight text-slate-900">{sectionInfo[activeSection].label}</h2>
                                <p className="mt-0.5 text-sm text-slate-500">{sectionInfo[activeSection].description}</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-2 shadow-sm shadow-slate-900/[0.03] backdrop-blur-sm lg:flex-row lg:items-center lg:justify-between">
                        <nav aria-label="Hotel sections" className="flex min-w-0 max-w-full gap-1 overflow-x-auto pb-1 lg:pb-0">
                            {(['overview', 'reservations', 'rooms', 'guests', 'billing', 'room-types'] as Section[]).map((section) => (
                                <button
                                    key={section}
                                    type="button"
                                    aria-current={activeSection === section ? 'page' : undefined}
                                    onClick={() => {
                                        setActiveSection(section);
                                        setQuery('');
                                    }}
                                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                                        activeSection === section
                                            ? 'bg-emerald-900 text-white shadow-sm shadow-emerald-950/15'
                                            : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-950'
                                    }`}
                                >
                                    {(() => {
                                        const SectionIcon = sectionInfo[section].icon;
                                        return (
                                            <SectionIcon className={`size-4 ${activeSection === section ? 'text-emerald-100' : 'text-slate-400'}`} />
                                        );
                                    })()}
                                    {sectionInfo[section].label}
                                    {section !== 'overview' && (
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                                                activeSection === section ? 'bg-white/15 text-white/80' : 'bg-slate-100 text-slate-500'
                                            }`}
                                        >
                                            {data.counts[section]}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </nav>
                        <div className="flex w-full shrink-0 items-center gap-2 lg:w-auto">
                            {activeSection !== 'overview' && (
                                <>
                                    <div className="relative min-w-0 flex-1 lg:flex-none">
                                        <Search className="absolute top-2.5 left-3 size-4 text-slate-400" />
                                        <Input
                                            value={query}
                                            onChange={(event) => setQuery(event.target.value)}
                                            placeholder={`Search ${sectionInfo[activeSection].label.toLowerCase()}`}
                                            className="h-9 w-full rounded-lg border-slate-200 bg-white pl-9 lg:w-56"
                                        />
                                    </div>
                                    <Button
                                        onClick={() => openCreate(activeSection)}
                                        size="sm"
                                        className="h-9 rounded-lg bg-emerald-800 hover:bg-emerald-900"
                                    >
                                        <Plus /> Add
                                    </Button>
                                </>
                            )}
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Refresh data"
                                onClick={() => void loadData()}
                                className="size-9 shrink-0 rounded-xl border-slate-200 bg-white"
                            >
                                <RefreshCw className="size-4" />
                            </Button>
                        </div>
                    </div>

                    {notice && (
                        <div
                            role="status"
                            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                        >
                            <Check className="size-4" /> {notice}
                        </div>
                    )}
                    {loadError && (
                        <div
                            role="alert"
                            className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <span className="flex items-center gap-2">
                                <CircleAlert className="size-4 shrink-0" /> {loadError}
                            </span>
                            <Button variant="outline" size="sm" onClick={() => void loadData()}>
                                Try again
                            </Button>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
                            <LoaderCircle className="size-5 animate-spin text-emerald-700" /> Loading hotel data…
                        </div>
                    ) : (
                        <>
                            {activeSection === 'overview' && (
                                <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
                                    <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
                                        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
                                            <div>
                                                <h2 className="font-serif text-xl text-slate-900">Recent reservations</h2>
                                                <p className="mt-1 text-sm text-slate-500">Your latest guest stays and booking status.</p>
                                            </div>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setActiveSection('reservations')}
                                                className="rounded-lg"
                                            >
                                                View all <ArrowUpRight />
                                            </Button>
                                        </div>
                                        {data.reservations.length ? (
                                            <div className="overflow-x-auto">
                                                <table className="w-full min-w-[640px] text-left text-sm">
                                                    <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                                                        <tr>
                                                            <th className="px-6 py-3">Guest</th>
                                                            <th className="px-4 py-3">Room</th>
                                                            <th className="px-4 py-3">Stay</th>
                                                            <th className="px-6 py-3 text-right">Total</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {data.reservations.slice(0, 5).map((reservation) => (
                                                            <tr key={reservation.id} className="hover:bg-slate-50/70">
                                                                <td className="px-6 py-4">
                                                                    <div className="font-medium text-slate-900">
                                                                        {reservation.guest?.name ?? 'Guest'}
                                                                    </div>
                                                                    <div className="mt-0.5 text-xs text-slate-500">Booking #{reservation.id}</div>
                                                                </td>
                                                                <td className="px-4 py-4 text-slate-700">
                                                                    Room {reservation.room?.room_number ?? '—'}
                                                                </td>
                                                                <td className="px-4 py-4">
                                                                    <div className="text-slate-700">{formatDate(reservation.check_in_date)}</div>
                                                                    <div className="mt-0.5 text-xs text-slate-500">
                                                                        {reservation.total_nights} nights
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 text-right font-semibold text-slate-900">
                                                                    {money(reservation.total_cost)}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <EmptyState
                                                title="No reservations yet"
                                                description="Create your first booking to see it here."
                                                actionLabel="Create reservation"
                                                onAction={() => openCreate('reservations')}
                                            />
                                        )}
                                    </Card>
                                    <div className="space-y-5">
                                        <Card className="rounded-2xl border-0 bg-slate-900 text-white shadow-sm">
                                            <CardContent className="p-6">
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <p className="text-sm text-slate-300">Reservation value</p>
                                                        <p className="mt-3 font-serif text-3xl">{money(allReservationsValue)}</p>
                                                    </div>
                                                    <span className="rounded-xl bg-white/10 p-3">
                                                        <CircleDollarSign className="size-5 text-emerald-300" />
                                                    </span>
                                                </div>
                                                <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-slate-300">
                                                    <ArrowDownLeft className="size-4 text-emerald-300" /> {money(collectedValue)} received from
                                                    recorded receipts
                                                </div>
                                            </CardContent>
                                        </Card>
                                        <Card className="rounded-2xl border-slate-200 shadow-sm">
                                            <CardContent className="p-5">
                                                <div className="mb-4 flex items-center justify-between">
                                                    <div>
                                                        <h3 className="font-serif text-lg text-slate-900">Room status</h3>
                                                        <p className="text-sm text-slate-500">Current inventory overview</p>
                                                    </div>
                                                    <BedDouble className="size-5 text-emerald-700" />
                                                </div>
                                                <div className="space-y-3">
                                                    <RoomStatusLine label="Available" count={roomCounts.available} color="bg-emerald-500" />
                                                    <RoomStatusLine label="Occupied" count={roomCounts.occupied} color="bg-amber-500" />
                                                    <RoomStatusLine label="Maintenance" count={roomCounts.maintenance} color="bg-rose-400" />
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </div>
                            )}
                            {activeSection === 'reservations' && (
                                <DataTable
                                    title="Reservations"
                                    description="Every reservation with its guest, room, dates, and current status."
                                    emptyTitle="No reservations found"
                                    emptyDescription="Add a reservation to get started."
                                    onCreate={() => openCreate('reservations')}
                                    rows={filteredReservations.map((reservation) => ({
                                        key: reservation.id,
                                        primary: reservation.guest?.name ?? 'Guest',
                                        secondary: `Booking #${reservation.id} · ${reservation.guest?.email ?? ''}`,
                                        cells: [
                                            `Room ${reservation.room?.room_number ?? '—'}${reservation.room?.room_type?.name ? ` · ${reservation.room.room_type.name}` : ''}`,
                                            `${formatDate(reservation.check_in_date)} – ${formatDate(reservation.check_out_date)} · ${reservation.total_nights} nights`,
                                        ],
                                        amount: money(reservation.total_cost),
                                        status: reservation.status,
                                        edit: () => openEdit('reservations', reservation),
                                    }))}
                                />
                            )}
                            {activeSection === 'rooms' && (
                                <DataTable
                                    title="Rooms"
                                    description="Room numbers, categories, nightly rates, and operating status."
                                    emptyTitle="No rooms found"
                                    emptyDescription={
                                        data.roomTypes.length
                                            ? 'Add your first room to begin tracking availability.'
                                            : 'Create a room type first, then add rooms to your property.'
                                    }
                                    onCreate={() => openCreate('rooms')}
                                    rows={filteredRooms.map((room) => ({
                                        key: room.id,
                                        primary: `Room ${room.room_number}`,
                                        secondary: room.room_type?.description ?? 'Room details',
                                        cells: [room.room_type?.name ?? 'No type', `${money(room.room_type?.night_rate)} / night`],
                                        status: room.status,
                                        edit: () => openEdit('rooms', room),
                                    }))}
                                    createDisabled={!data.options.roomTypes.length}
                                />
                            )}
                            {activeSection === 'guests' && (
                                <DataTable
                                    title="Guest directory"
                                    description="Guest contact details and stay history."
                                    emptyTitle="No guests found"
                                    emptyDescription="Add a guest or create a reservation to get started."
                                    onCreate={() => openCreate('guests')}
                                    rows={filteredGuests.map((guest) => ({
                                        key: guest.id,
                                        primary: guest.name,
                                        secondary: guest.email,
                                        cells: [
                                            guest.phone,
                                            `${guest.reservations?.length ?? 0} reservation${guest.reservations?.length === 1 ? '' : 's'}`,
                                        ],
                                        edit: () => openEdit('guests', guest),
                                    }))}
                                />
                            )}
                            {activeSection === 'billing' && (
                                <DataTable
                                    title="Billing receipts"
                                    description="Payments recorded against hotel reservations."
                                    emptyTitle="No receipts found"
                                    emptyDescription="Record a payment for an existing reservation."
                                    onCreate={() => openCreate('billing')}
                                    rows={filteredReceipts.map((receipt) => ({
                                        key: receipt.id,
                                        primary: receipt.reservation?.guest?.name ?? `Reservation #${receipt.reservation_id}`,
                                        secondary: `Receipt #${receipt.id} · Reservation #${receipt.reservation_id}`,
                                        cells: [readableStatus(receipt.payment_method), formatDate(receipt.paid_at)],
                                        amount: money(receipt.amount_paid),
                                        edit: () => openEdit('billing', receipt),
                                    }))}
                                    createDisabled={!data.options.reservations.length}
                                />
                            )}
                            {activeSection === 'room-types' && (
                                <DataTable
                                    title="Room types"
                                    description="Room categories and base nightly rates used to calculate reservation totals."
                                    emptyTitle="No room types found"
                                    emptyDescription="Create a room type before adding rooms."
                                    onCreate={() => openCreate('room-types')}
                                    rows={filteredRoomTypes.map((roomType) => ({
                                        key: roomType.id,
                                        primary: roomType.name,
                                        secondary: roomType.description || 'No description provided',
                                        cells: [`${roomType.rooms_count ?? 0} rooms`, 'Nightly rate'],
                                        amount: money(roomType.night_rate),
                                        edit: () => openEdit('room-types', roomType),
                                    }))}
                                />
                            )}
                        </>
                    )}
                </div>
            </div>
            <Dialog open={Boolean(form)} onOpenChange={(open) => !open && setForm(null)}>
                {form && (
                    <ManagementForm
                        key={`${form.entity}-${form.item?.id ?? 'new'}`}
                        form={form}
                        data={data}
                        onClose={() => setForm(null)}
                        onSaved={onSaved}
                    />
                )}
            </Dialog>
        </AppLayout>
    );
}

function MetricCard({
    title,
    value,
    detail,
    icon: Icon,
    tint,
}: {
    title: string;
    value: string;
    detail: string;
    icon: typeof DoorOpen;
    tint: string;
}) {
    const tintClasses: Record<string, string> = {
        emerald: 'bg-emerald-50 text-emerald-700',
        blue: 'bg-blue-50 text-blue-700',
        violet: 'bg-violet-50 text-violet-700',
        amber: 'bg-amber-50 text-amber-700',
    };

    return (
        <Card className="group relative overflow-hidden rounded-2xl border-slate-200/80 bg-white shadow-[0_3px_14px_-10px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-current to-transparent opacity-0 transition-opacity group-hover:opacity-20" />
            <CardContent className="flex items-start justify-between gap-3 p-5">
                <div className="min-w-0">
                    <p className="text-sm font-medium tracking-wide text-slate-500">{title}</p>
                    <p className="mt-3 truncate font-serif text-3xl tracking-tight text-slate-900">{value}</p>
                    <p className="mt-1.5 truncate text-xs text-slate-500">{detail}</p>
                </div>
                <span
                    className={`rounded-2xl p-3 ring-1 ring-black/[0.03] transition-transform duration-200 group-hover:scale-105 ${tintClasses[tint]}`}
                >
                    <Icon className="size-5" strokeWidth={1.8} />
                </span>
            </CardContent>
        </Card>
    );
}

function RoomStatusLine({ label, count, color }: { label: string; count: number; color: string }) {
    return (
        <div className="flex items-center gap-3 text-sm">
            <span className={`size-2 rounded-full ${color}`} />
            <span className="flex-1 text-slate-600">{label}</span>
            <span className="font-semibold text-slate-900">{count}</span>
        </div>
    );
}

function EmptyState({
    title,
    description,
    actionLabel,
    onAction,
}: {
    title: string;
    description: string;
    actionLabel: string;
    onAction: () => void;
}) {
    return (
        <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="mb-4 rounded-2xl bg-slate-100 p-3 text-slate-500">
                <ClipboardList className="size-6" />
            </span>
            <h3 className="font-medium text-slate-900">{title}</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
            <Button onClick={onAction} variant="outline" size="sm" className="mt-5 rounded-lg">
                <Plus />
                {actionLabel}
            </Button>
        </div>
    );
}

function DataTable({
    title,
    description,
    emptyTitle,
    emptyDescription,
    rows,
    onCreate,
    createDisabled = false,
}: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyDescription: string;
    rows: {
        key: number;
        primary: string;
        secondary: string;
        cells: string[];
        amount?: string;
        status?: string;
        edit: () => void;
    }[];
    onCreate: () => void;
    createDisabled?: boolean;
}) {
    return (
        <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
                <div>
                    <h2 className="font-serif text-xl text-slate-900">{title}</h2>
                    <p className="mt-1 text-sm text-slate-500">{description}</p>
                </div>
                <Button onClick={onCreate} disabled={createDisabled} className="rounded-lg bg-emerald-800 hover:bg-emerald-900">
                    <Plus /> Add new
                </Button>
            </div>
            {rows.length ? (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                            <tr>
                                <th className="px-6 py-3">Details</th>
                                <th className="px-4 py-3">Information</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-6 py-3 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rows.map((row) => (
                                <tr key={row.key} className="transition-colors hover:bg-slate-50/70">
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-slate-900">{row.primary}</div>
                                        <div className="mt-1 text-xs text-slate-500">{row.secondary}</div>
                                    </td>
                                    <td className="px-4 py-4">
                                        <div className="space-y-1 text-slate-600">
                                            {row.cells.map((cell) => (
                                                <div key={cell}>{cell}</div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 font-semibold text-slate-900">{row.amount ?? '—'}</td>
                                    <td className="px-4 py-4">
                                        {row.status ? <StatusBadge status={row.status} /> : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <Button variant="outline" size="sm" onClick={row.edit} className="rounded-lg">
                                            Edit
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState title={emptyTitle} description={emptyDescription} actionLabel="Add new" onAction={onCreate} />
            )}
        </Card>
    );
}
