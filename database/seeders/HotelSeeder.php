<?php

namespace Database\Seeders;

use App\Models\BillingReceipt;
use App\Models\Guest;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class HotelSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $hotelRawReservations = [
                [
                    'reservation_id' => 1,
                    'guest_name' => 'Juan Dela Cruz',
                    'guest_email' => 'juan.delacruz@example.test',
                    'guest_phone' => '+63 (917) 123-4567',
                    'room_number' => '102',
                    'room_type_name' => 'Standard',
                    'night_rate' => 2500,
                    'check_in_date' => '2026-12-01',
                    'check_out_date' => '2026-12-03',
                    'total_nights' => 2,
                    'total_cost' => 5000,
                    'payment_method' => 'cash',
                    'reservation_status' => 'confirmed',
                ],
                [
                    'reservation_id' => 2,
                    'guest_name' => 'Maria Santos',
                    'guest_email' => 'maria.santos@example.test',
                    'guest_phone' => '0918-123-4567',
                    'room_number' => '201',
                    'room_type_name' => 'Deluxe',
                    'night_rate' => 4000,
                    'check_in_date' => '2026-12-05',
                    'check_out_date' => '2026-12-08',
                    'total_nights' => 3,
                    'total_cost' => 12000,
                    'payment_method' => 'card',
                    'reservation_status' => 'confirmed',
                ],
            ];

            $roomInventory = [
                ['room_number' => '101', 'room_type_name' => 'Standard', 'status' => 'available'],
                ['room_number' => '102', 'room_type_name' => 'Standard', 'status' => 'occupied'],
                ['room_number' => '201', 'room_type_name' => 'Deluxe', 'status' => 'available'],
                ['room_number' => '301', 'room_type_name' => 'Suite', 'status' => 'Maintenance'],
            ];

            $roomTypes = collect([
                ['name' => 'Standard', 'description' => 'Comfortable room for everyday stays.', 'night_rate' => 2500],
                ['name' => 'Deluxe', 'description' => 'Spacious room with upgraded amenities.', 'night_rate' => 4000],
                ['name' => 'Suite', 'description' => 'Premium suite with a separate living area.', 'night_rate' => 6500],
            ])->mapWithKeys(fn (array $roomType) => [
                $roomType['name'] => RoomType::query()->updateOrCreate(
                    ['name' => $roomType['name']],
                    $roomType,
                ),
            ]);

            $rooms = collect($roomInventory)->mapWithKeys(function (array $room) use ($roomTypes) {
                $roomType = $roomTypes[$room['room_type_name']];
                return [
                    $room['room_number'] => Room::query()->updateOrCreate(
                        ['room_number' => $room['room_number']],
                        [
                            'room_type_id' => $roomType->id,
                            'status' => strtolower($room['status']),
                        ],
                    ),
                ];
            });

            Guest::query()->updateOrCreate(
                ['email' => 'alex.reyes@example.test'],
                [
                    'name' => 'Alex Reyes',
                    'phone' => '+639191234567',
                ],
            );

            $hotelService = app(\App\Services\HotelService::class);

            foreach ($hotelRawReservations as $rawReservation) {
                $guest = Guest::query()->updateOrCreate(
                    ['email' => strtolower(trim($rawReservation['guest_email']))],
                    [
                        'name' => trim(strip_tags($rawReservation['guest_name'])),
                        'phone' => $rawReservation['guest_phone'],
                    ],
                );

                $room = $rooms[$rawReservation['room_number']];
                $checkIn = CarbonImmutable::parse($rawReservation['check_in_date'])->toDateString();
                $checkOut = CarbonImmutable::parse($rawReservation['check_out_date'])->toDateString();

                $reservationData = [
                    'guest_id' => $guest->id,
                    'room_id' => $room->id,
                    'check_in_date' => $checkIn,
                    'check_out_date' => $checkOut,
                    'status' => $rawReservation['reservation_status'],
                    'payment_method' => strtolower(trim($rawReservation['payment_method'])),
                ];

                $reservation = Reservation::query()->where([
                    'guest_id' => $guest->id,
                    'room_id' => $room->id,
                    'check_in_date' => $checkIn,
                    'check_out_date' => $checkOut,
                ])->first();

                if ($reservation) {
                    $reservation = $hotelService->updateReservation($reservation->id, $reservationData);
                } else {
                    $reservation = $hotelService->createReservation($reservationData);
                }

                BillingReceipt::query()->updateOrCreate(
                    ['reservation_id' => $reservation->id],
                    [
                        'payment_method' => strtolower(trim($rawReservation['payment_method'])),
                        'amount_paid' => $reservation->total_cost,
                        'paid_at' => CarbonImmutable::parse($checkIn)->subDay()->setTime(12, 0),
                    ],
                );
            }
        });
    }
}
