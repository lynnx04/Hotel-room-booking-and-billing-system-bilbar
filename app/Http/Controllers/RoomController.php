<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRoomRequest;
use App\Http\Requests\UpdateRoomRequest;
use App\Models\Room;
use App\Models\RoomType;
use App\Services\HotelService;

class RoomController extends Controller
{
    public function index()
    {
        return response()->json(
            Room::query()->with('roomType')->orderBy('room_number')->paginate(15)  // optimize the query to only get the necessary fields
        );
    }

    public function create()
    {
        return response()->json([
            'room_types' => RoomType::query()->orderBy('name')->get(),
            'statuses' => Room::STATUSES,
        ]);
    }

    public function store(StoreRoomRequest $request, HotelService $hotelService)
    {
        $room = $hotelService->createRoom($request->validated());

        return response()->json(['data' => $room], 201);
    }

    public function update(UpdateRoomRequest $request, int $room, HotelService $hotelService)
    {
        return response()->json([
            'data' => $hotelService->updateRoom($room, $request->validated()),
        ]);
    }
}
