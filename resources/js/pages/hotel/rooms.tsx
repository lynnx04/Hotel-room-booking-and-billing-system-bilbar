import HotelResourcePage, { type ResourceField, type ResourcePaginator } from '@/components/hotel-resource-page';

type RoomTypeOption = { id: number; name: string };

type Props = {
    mode: 'index' | 'create';
    rooms?: ResourcePaginator;
    room_types?: RoomTypeOption[];
    statuses?: string[];
    success?: string;
};

export default function RoomsPage({ mode, rooms, room_types = [], statuses = [], success }: Props) {
    const fields: ResourceField[] = [
        {
            name: 'room_type_id',
            label: 'Room type',
            options: room_types.map((roomType) => ({ value: String(roomType.id), label: roomType.name })),
        },
        { name: 'room_number', label: 'Room number' },
        {
            name: 'status',
            label: 'Status',
            options: statuses.map((status) => ({ value: status, label: status.replaceAll('_', ' ') })),
        },
    ];

    return (
        <HotelResourcePage
            title="Rooms"
            resourcePath="/rooms"
            mode={mode}
            records={rooms}
            fields={fields}
            columns={[
                { key: 'room_number', label: 'Room number' },
                { key: 'room_type.name', label: 'Room type' },
                { key: 'status', label: 'Status' },
            ]}
            success={success}
        />
    );
}
