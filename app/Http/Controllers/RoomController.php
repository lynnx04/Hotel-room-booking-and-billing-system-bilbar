<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRoomRequest;
use App\Http\Requests\UpdateRoomRequest;
use App\Models\Room;
use App\Models\RoomStatus;
use App\Models\RoomType;
use App\Services\HotelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RoomController extends Controller
{
    public function __construct(
        private readonly HotelService $hotelService,
    ) {}

    public function index(Request $request): JsonResponse|Response
    {
        $rooms = Room::query()
            ->select(['id', 'room_type_id', 'room_number', 'status'])
            ->with('roomType:id,name,description,night_rate')
            ->orderBy('room_number')
            ->paginate(15);

        if ($request->expectsJson()) {
            return response()->json($rooms);
        }

        return Inertia::render('hotel/rooms', [
            'mode' => 'index',
            'rooms' => $rooms,
            'success' => $request->session()->get('success'),
        ]);
    }

    public function create(Request $request): JsonResponse|Response
    {
        $formData = [
            'room_types' => RoomType::query()->orderBy('name')->get(),
            'statuses' => RoomStatus::values(),
        ];

        if ($request->expectsJson()) {
            return response()->json($formData);
        }

        return Inertia::render('hotel/rooms', [
            'mode' => 'create',
            ...$formData,
        ]);
    }

    public function store(StoreRoomRequest $request): JsonResponse|RedirectResponse
    {
        $room = $this->hotelService->createRoom($request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $room], 201);
        }

        return to_route('rooms.index')->with('success', 'Room created successfully.');
    }

    public function update(
        UpdateRoomRequest $request,
        int $room,
    ): JsonResponse|RedirectResponse
    {
        $updatedRoom = $this->hotelService->updateRoom($room, $request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $updatedRoom]);
        }

        return to_route('rooms.index')->with('success', 'Room updated successfully.');
    }
}
