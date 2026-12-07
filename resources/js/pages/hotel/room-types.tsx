import HotelResourcePage, { type ResourceField, type ResourcePaginator } from '@/components/hotel-resource-page';

type Props = {
    mode: 'index' | 'create';
    roomTypes?: ResourcePaginator;
    success?: string;
};

const fields: ResourceField[] = [
    { name: 'name', label: 'Name' },
    { name: 'description', label: 'Description', type: 'textarea', required: false },
    { name: 'night_rate', label: 'Nightly rate', type: 'number' },
];

export default function RoomTypesPage({ mode, roomTypes, success }: Props) {
    return (
        <HotelResourcePage
            title="Room types"
            resourcePath="/room-types"
            mode={mode}
            records={roomTypes}
            fields={fields}
            columns={[
                { key: 'name', label: 'Name' },
                { key: 'description', label: 'Description' },
                { key: 'night_rate', label: 'Nightly rate' },
                { key: 'rooms_count', label: 'Rooms' },
            ]}
            success={success}
        />
    );
}
