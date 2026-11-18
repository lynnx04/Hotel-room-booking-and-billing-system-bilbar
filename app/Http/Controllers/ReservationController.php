<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReservationRequest;
use App\Http\Requests\UpdateReservationRequest;
use App\Models\Guest;
use App\Models\Reservation;
use App\Models\Room;
use App\Services\HotelService;

class ReservationController extends Controller
{
    public function index()
    {
        return response()->json(
            Reservation::query()
                ->with(['guest', 'room.roomType', 'billingReceipt'])
                ->latest()
                ->paginate(15)
        );
    }

    public function create()
    {
        return response()->json([
            'guests' => Guest::query()->orderBy('name')->get(),
            'rooms' => Room::query()
                ->with('roomType')
                ->where('status', '!=', 'maintenance')
                ->orderBy('room_number')
                ->get(),
            'statuses' => Reservation::STATUSES,
        ]);
    }

    public function store(StoreReservationRequest $request, HotelService $hotelService)
    {
        $reservation = $hotelService->createReservation($request->validated());

        return response()->json(['data' => $reservation], 201);
    }

    public function update(UpdateReservationRequest $request, int $reservation, HotelService $hotelService)
    {
        return response()->json([
            'data' => $hotelService->updateReservation($reservation, $request->validated()),
        ]);
    }
}
