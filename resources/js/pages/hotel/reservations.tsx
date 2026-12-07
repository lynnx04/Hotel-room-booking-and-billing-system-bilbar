import HotelResourcePage, { type ResourceField, type ResourcePaginator } from '@/components/hotel-resource-page';

type GuestOption = { id: number; name: string; email: string };
type RoomOption = { id: number; room_number: string; room_type?: { name: string; night_rate: string } };

type Props = {
    mode: 'index' | 'create';
    reservations?: ResourcePaginator;
    guests?: GuestOption[];
    rooms?: RoomOption[];
    statuses?: string[];
    success?: string;
};

export default function ReservationsPage({ mode, reservations, guests = [], rooms = [], statuses = [], success }: Props) {
    const baseFields: ResourceField[] = [
        {
            name: 'guest_id',
            label: 'Guest',
            options: guests.map((guest) => ({ value: String(guest.id), label: guest.name })),
        },
        {
            name: 'room_id',
            label: 'Room',
            options: rooms.map((room) => ({
                value: String(room.id),
                label: `${room.room_number}${room.room_type ? ` — ${room.room_type.name}` : ''}`,
            })),
        },
        { name: 'check_in_date', label: 'Check-in', type: 'date' },
        { name: 'check_out_date', label: 'Check-out', type: 'date' },
        {
            name: 'status',
            label: 'Status',
            options: statuses.map((status) => ({ value: status, label: status.replaceAll('_', ' ') })),
        },
    ];

    return (
        <HotelResourcePage
            title="Reservations"
            resourcePath="/reservations"
            mode={mode}
            records={reservations}
            fields={[...baseFields, { name: 'payment_method', label: 'Payment method', required: false }]}
            updateFields={baseFields}
            columns={[
                { key: 'id', label: 'Reservation' },
                { key: 'guest.name', label: 'Guest' },
                { key: 'room.room_number', label: 'Room' },
                { key: 'check_in_date', label: 'Check-in' },
                { key: 'check_out_date', label: 'Check-out' },
                { key: 'total_nights', label: 'Nights' },
                { key: 'total_cost', label: 'Total' },
                { key: 'status', label: 'Status' },
            ]}
            success={success}
        />
    );
}
