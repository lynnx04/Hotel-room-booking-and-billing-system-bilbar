<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReservationRequest;
use App\Http\Requests\UpdateReservationRequest;
use App\Models\Guest;
use App\Models\Reservation;
use App\Models\ReservationStatus;
use App\Models\Room;
use App\Services\HotelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReservationController extends Controller
{
    public function __construct(
        private readonly HotelService $hotelService,
    ) {}

    public function index(Request $request): JsonResponse|Response
    {
        $reservations = Reservation::query()
            ->select([
                'id',
                'guest_id',
                'room_id',
                'check_in_date',
                'check_out_date',
                'total_nights',
                'total_cost',
                'status',
            ])
            ->with([
                'guest:id,name,email',
                'room:id,room_type_id,room_number',
                'room.roomType:id,name',
                'billingReceipt:id,reservation_id,payment_method,amount_paid,paid_at',
            ])
            ->latest()
            ->paginate(15);

        if ($request->expectsJson()) {
            return response()->json($reservations);
        }

        return Inertia::render('hotel/reservations', [
            'mode' => 'index',
            'reservations' => $reservations,
            'success' => $request->session()->get('success'),
        ]);
    }

    public function create(Request $request): JsonResponse|Response
    {
        $formData = [
            'guests' => Guest::query()
                ->select(['id', 'name', 'email'])
                ->orderBy('name')
                ->get(),
            'rooms' => Room::query()
                ->select(['id', 'room_type_id', 'room_number', 'status'])
                ->with('roomType:id,name,night_rate')
                ->where('status', '!=', 'maintenance')
                ->orderBy('room_number')
                ->get(),
            'statuses' => ReservationStatus::values(),
        ];

        if ($request->expectsJson()) {
            return response()->json($formData);
        }

        return Inertia::render('hotel/reservations', [
            'mode' => 'create',
            ...$formData,
        ]);
    }

    public function store(StoreReservationRequest $request): JsonResponse|RedirectResponse
    {
        $reservation = $this->hotelService->createReservation($request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $reservation], 201);
        }

        return to_route('reservations.index')->with('success', 'Reservation created successfully.');
    }

    public function update(
        UpdateReservationRequest $request,
        int $reservation,
    ): JsonResponse|RedirectResponse
    {
        $updatedReservation = $this->hotelService->updateReservation($reservation, $request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $updatedReservation]);
        }

        return to_route('reservations.index')->with('success', 'Reservation updated successfully.');
    }
}
