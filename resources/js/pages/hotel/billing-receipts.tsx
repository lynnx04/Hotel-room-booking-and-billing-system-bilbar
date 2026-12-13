import HotelResourcePage, { type ResourceField, type ResourcePaginator } from '@/components/hotel-resource-page';

type ReservationOption = {
    id: number;
    total_cost: string;
    guest?: { name: string };
    room?: { room_number: string };
};

type Props = {
    mode: 'index' | 'create';
    billingReceipts?: ResourcePaginator;
    reservations?: ReservationOption[];
    success?: string;
};

const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'card', label: 'Card' },
    { value: 'bank_transfer', label: 'Bank transfer' },
    { value: 'gcash', label: 'GCash' },
];

export default function BillingReceiptsPage({ mode, billingReceipts, reservations = [], success }: Props) {
    const fields: ResourceField[] = [
        {
            name: 'reservation_id',
            label: 'Reservation',
            options: reservations.map((reservation) => ({
                value: String(reservation.id),
                label: `#${reservation.id} — ${reservation.guest?.name ?? 'Guest'} / ${reservation.room?.room_number ?? 'Room'}`,
            })),
        },
        {
            name: 'payment_method',
            label: 'Payment method',
            options: paymentMethods.map((method) => ({ value: method.value, label: method.label })),
        },
        { name: 'amount_paid', label: 'Amount paid', type: 'number' },
        { name: 'paid_at', label: 'Paid at', type: 'datetime-local', required: false },
    ];

    return (
        <HotelResourcePage
            title="Billing receipts"
            resourcePath="/billing-receipts"
            mode={mode}
            records={billingReceipts}
            fields={fields}
            updateFields={fields.filter((field) => field.name !== 'reservation_id')}
            columns={[
                { key: 'id', label: 'Receipt' },
                { key: 'reservation.guest.name', label: 'Guest' },
                { key: 'reservation.room.room_number', label: 'Room' },
                { key: 'payment_method', label: 'Payment method' },
                { key: 'amount_paid', label: 'Amount paid' },
                { key: 'paid_at', label: 'Paid at' },
            ]}
            success={success}
        />
    );
}
