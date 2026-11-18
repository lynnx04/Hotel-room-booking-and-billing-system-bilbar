<?php

namespace App\Services;

use App\Models\BillingReceipt;
use App\Models\Guest;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class HotelService
{
    public function createGuest(array $data): Guest
    {
        return DB::transaction(function () use ($data) {
            return Guest::create($this->sanitizeGuestData($data));
        });
    }

    public function updateGuest(int $id, array $data): Guest
    {
        return DB::transaction(function () use ($id, $data) {
            $guest = Guest::query()->lockForUpdate()->findOrFail($id);
            $guest->update($this->sanitizeGuestData($data));

            return $guest->load('reservations');
        });
    }

    public function createRoom(array $data): Room
    {
        return DB::transaction(function () use ($data) {
            $data['room_number'] = $this->cleanString($data['room_number']);

            return Room::create($data)->load('roomType');
        });
    }

    public function updateRoom(int $id, array $data): Room
    {
        return DB::transaction(function () use ($id, $data) {
            $room = Room::query()->lockForUpdate()->findOrFail($id);

            if (array_key_exists('room_number', $data)) {
                $data['room_number'] = $this->cleanString($data['room_number']);
            }

            $room->update($data);

            return $room->load('roomType');
        });
    }

    public function createRoomType(array $data): RoomType
    {
        return DB::transaction(function () use ($data) {
            return RoomType::create($this->sanitizeRoomTypeData($data));
        });
    }

    public function updateRoomType(int $id, array $data): RoomType
    {
        return DB::transaction(function () use ($id, $data) {
            $roomType = RoomType::query()->lockForUpdate()->findOrFail($id);
            $roomType->update($this->sanitizeRoomTypeData($data));

            return $roomType;
        });
    }

    public function createBillingReceipt(array $data): BillingReceipt
    {
        return DB::transaction(function () use ($data) {
            $reservation = Reservation::query()
                ->lockForUpdate()
                ->findOrFail($data['reservation_id']);
            $this->ensureValidPaymentAmount((float) $data['amount_paid'], (float) $reservation->total_cost);

            $receipt = $reservation->billingReceipt()->create([
                'payment_method' => $this->cleanString($data['payment_method']),
                'amount_paid' => $data['amount_paid'],
                'paid_at' => isset($data['paid_at']) ? CarbonImmutable::parse($data['paid_at']) : now(),
            ]);

            return $receipt->load(['reservation.guest', 'reservation.room.roomType']);
        });
    }

    public function updateBillingReceipt(int $id, array $data): BillingReceipt
    {
        return DB::transaction(function () use ($id, $data) {
            $receipt = BillingReceipt::query()->lockForUpdate()->findOrFail($id);
            $reservation = Reservation::query()
                ->lockForUpdate()
                ->findOrFail($receipt->reservation_id);
            $amountPaid = (float) ($data['amount_paid'] ?? $receipt->amount_paid);
            $this->ensureValidPaymentAmount($amountPaid, (float) $reservation->total_cost);

            $receipt->update([
                'payment_method' => isset($data['payment_method'])
                    ? $this->cleanString($data['payment_method'])
                    : $receipt->payment_method,
                'amount_paid' => $amountPaid,
                'paid_at' => isset($data['paid_at'])
                    ? CarbonImmutable::parse($data['paid_at'])
                    : $receipt->paid_at,
            ]);

            return $receipt->load(['reservation.guest', 'reservation.room.roomType']);
        });
    }

    public function createReservation(array $data): Reservation
    {
        return DB::transaction(function () use ($data) {
            $paymentMethod = $data['payment_method'] ?? null;
            unset($data['payment_method']);

            $this->sanitizeGuest(Guest::query()->findOrFail($data['guest_id']));
            $room = Room::query()
                ->with('roomType')
                ->lockForUpdate()
                ->findOrFail($data['room_id']);

            $checkIn = CarbonImmutable::parse($data['check_in_date'])->startOfDay();
            $checkOut = CarbonImmutable::parse($data['check_out_date'])->startOfDay();
            $this->ensureValidDates($checkIn, $checkOut);
            $this->ensureRoomCanBeBooked($room, $checkIn, $checkOut);

            $nights = $checkIn->diff($checkOut)->days;
            $totalCost = round((float) $room->roomType->night_rate * $nights, 2);

            $reservation = Reservation::create([
                'guest_id' => $data['guest_id'],
                'room_id' => $room->id,
                'check_in_date' => $checkIn->toDateString(),
                'check_out_date' => $checkOut->toDateString(),
                'total_nights' => $nights,
                'total_cost' => $totalCost,
                'status' => $data['status'] ?? 'confirmed',
            ]);

            if ($paymentMethod !== null) {
                $this->recordPayment($reservation, $paymentMethod);
            }

            return $reservation->load(['guest', 'room.roomType', 'billingReceipt']);
        });
    }

    public function updateReservation(int $id, array $data): Reservation
    {
        return DB::transaction(function () use ($id, $data) {
            $reservation = Reservation::query()->lockForUpdate()->findOrFail($id);
            $room = Room::query()
                ->with('roomType')
                ->lockForUpdate()
                ->findOrFail($data['room_id'] ?? $reservation->room_id);
            $checkIn = CarbonImmutable::parse($data['check_in_date'] ?? $reservation->check_in_date);
            $checkOut = CarbonImmutable::parse($data['check_out_date'] ?? $reservation->check_out_date);

            $this->sanitizeGuest(Guest::query()->findOrFail($data['guest_id'] ?? $reservation->guest_id));
            $this->ensureValidDates($checkIn, $checkOut);
            $this->ensureRoomCanBeBooked($room, $checkIn, $checkOut, $reservation->id);

            $reservation->update([
                'guest_id' => $data['guest_id'] ?? $reservation->guest_id,
                'room_id' => $room->id,
                'check_in_date' => $checkIn->toDateString(),
                'check_out_date' => $checkOut->toDateString(),
                'total_nights' => $checkIn->diff($checkOut)->days,
                'total_cost' => round((float) $room->roomType->night_rate * $checkIn->diff($checkOut)->days, 2),
                'status' => $data['status'] ?? $reservation->status,
            ]);

            return $reservation->load(['guest', 'room.roomType', 'billingReceipt']);
        });
    }

    private function ensureValidDates(CarbonImmutable $checkIn, CarbonImmutable $checkOut): void
    {
        if ($checkOut->lessThanOrEqualTo($checkIn)) {
            throw ValidationException::withMessages([
                'check_out_date' => 'The check-out date must be after the check-in date.',
            ]);
        }
    }

    private function ensureValidPaymentAmount(float $amountPaid, float $reservationTotal): void
    {
        if ($amountPaid <= 0 || $amountPaid > $reservationTotal) {
            throw ValidationException::withMessages([
                'amount_paid' => 'The payment must be greater than zero and cannot exceed the reservation total.',
            ]);
        }
    }

    private function ensureRoomCanBeBooked(
        Room $room,
        CarbonImmutable $checkIn,
        CarbonImmutable $checkOut,
        ?int $ignoreReservationId = null,
    ): void {
        if (strtolower(trim((string) $room->status)) === 'maintenance') {
            throw ValidationException::withMessages([
                'room_id' => 'A room under maintenance cannot be booked.',
            ]);
        }

        $overlappingReservations = $room->reservations()
            ->where('status', '!=', 'cancelled')
            ->where('check_in_date', '<', $checkOut->toDateString())
            ->where('check_out_date', '>', $checkIn->toDateString());

        if ($ignoreReservationId !== null) {
            $overlappingReservations->whereKeyNot($ignoreReservationId);
        }

        if ($overlappingReservations->exists()) {
            throw ValidationException::withMessages([
                'room_id' => 'The room is already reserved for the selected dates.',
            ]);
        }
    }

    private function recordPayment(Reservation $reservation, string $paymentMethod): void
    {
        $receipt = BillingReceipt::query()->firstOrNew([
            'reservation_id' => $reservation->id,
        ]);
        $receipt->fill([
            'payment_method' => $this->cleanString($paymentMethod),
            'amount_paid' => $reservation->total_cost,
            'paid_at' => $receipt->paid_at ?? now(),
        ]);
        $receipt->save();
    }

    private function sanitizeGuest(Guest $guest): void
    {
        $guest->update($this->sanitizeGuestData([
            'name' => $guest->name,
            'email' => $guest->email,
            'phone' => $guest->phone,
        ]));
    }

    private function sanitizeGuestData(array $data): array
    {
        foreach (['name', 'email', 'phone'] as $field) {
            if (! array_key_exists($field, $data)) {
                continue;
            }

            $data[$field] = $this->cleanString($data[$field]);
        }

        if (array_key_exists('email', $data)) {
            $data['email'] = strtolower($data['email']);
        }

        if (array_key_exists('phone', $data)) {
            $data['phone'] = $this->normalizePhone($data['phone']);
        }

        return $data;
    }

    private function sanitizeRoomTypeData(array $data): array
    {
        foreach (['name', 'description'] as $field) {
            if (isset($data[$field])) {
                $data[$field] = $this->cleanString($data[$field]);
            }
        }

        return $data;
    }

    private function normalizePhone(string $phone): string
    {
        $phone = trim($phone);
        $hasInternationalPrefix = str_starts_with($phone, '+') || str_starts_with($phone, '00');
        $digits = preg_replace('/\D/', '', $phone) ?? '';

        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        }

        if (! $hasInternationalPrefix && str_starts_with($digits, '0') && strlen($digits) === 11) {
            $digits = '63'.substr($digits, 1);
            $hasInternationalPrefix = true;
        } elseif (! $hasInternationalPrefix && str_starts_with($digits, '63') && strlen($digits) === 12) {
            $hasInternationalPrefix = true;
        }

        return ($hasInternationalPrefix ? '+' : '').$digits;
    }

    private function cleanString(string $value): string
    {
        return trim(strip_tags($value));
    }
}
