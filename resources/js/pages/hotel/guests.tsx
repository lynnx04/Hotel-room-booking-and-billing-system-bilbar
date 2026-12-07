import HotelResourcePage, { type ResourceField, type ResourcePaginator } from '@/components/hotel-resource-page';

type Props = {
    mode: 'index' | 'create';
    guests?: ResourcePaginator;
    success?: string;
};

const fields: ResourceField[] = [
    { name: 'name', label: 'Name' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'phone', label: 'Phone', type: 'tel' },
];

export default function GuestsPage({ mode, guests, success }: Props) {
    return (
        <HotelResourcePage
            title="Guests"
            resourcePath="/guests"
            mode={mode}
            records={guests}
            fields={fields}
            columns={[
                { key: 'name', label: 'Name' },
                { key: 'email', label: 'Email' },
                { key: 'phone', label: 'Phone' },
                { key: 'reservations_count', label: 'Reservations' },
            ]}
            success={success}
        />
    );
}
