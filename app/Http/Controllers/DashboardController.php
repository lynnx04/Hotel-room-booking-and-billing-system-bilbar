<?php

namespace App\Http\Controllers;

use App\Models\BillingReceipt;
use App\Models\Guest;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $roomStatuses = Room::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $reservationStatuses = Reservation::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return Inertia::render('dashboard', [
            'dashboard' => [
                'counts' => [
                    'guests' => Guest::query()->count(),
                    'room_types' => RoomType::query()->count(),
                    'rooms' => Room::query()->count(),
                    'reservations' => Reservation::query()->count(),
                    'billing_receipts' => BillingReceipt::query()->count(),
                ],
                'rooms' => [
                    'available' => (int) ($roomStatuses['available'] ?? 0),
                    'occupied' => (int) ($roomStatuses['occupied'] ?? 0),
                    'maintenance' => (int) ($roomStatuses['maintenance'] ?? 0),
                ],
                'reservations' => [
                    'confirmed' => (int) ($reservationStatuses['confirmed'] ?? 0),
                    'checked_in' => (int) ($reservationStatuses['checked_in'] ?? 0),
                    'checked_out' => (int) ($reservationStatuses['checked_out'] ?? 0),
                    'cancelled' => (int) ($reservationStatuses['cancelled'] ?? 0),
                ],
                'total_revenue' => (float) BillingReceipt::query()->sum('amount_paid'),
                'recent_reservations' => Reservation::query()
                    ->with(['guest', 'room.roomType'])
                    ->latest()
                    ->limit(5)
                    ->get(),
            ],
        ]);
    }
}
