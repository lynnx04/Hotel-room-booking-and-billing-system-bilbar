<?php

namespace App\Http\Controllers;

use App\Models\RoomType;
use App\Services\HotelService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoomTypeController extends Controller
{
    public function index()
    {
        return response()->json(
            RoomType::query()->withCount('rooms')->orderBy('name')->paginate(15) // optimize the query to only get the necessary fields
        );
    }

    public function create()
    {
        return response()->json(['fields' => ['name', 'description', 'night_rate']]);
    }

    public function store(Request $request, HotelService $hotelService)
    {
        // same also - must be in the FORM REQUEST class
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique('room_types', 'name')],
            'description' => ['nullable', 'string', 'max:2000'],
            'night_rate' => ['required', 'numeric', 'gt:0'],
        ], [
            'name.unique' => 'This room type already exists.',
            'night_rate.gt' => 'The nightly rate must be greater than zero.',
        ]);
        $roomType = $hotelService->createRoomType($validated);

        return response()->json(['data' => $roomType], 201);
    }

    public function update(Request $request, int $roomType, HotelService $hotelService)
    {

    // same also - must be in the FORM REQUEST class
        $validated = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('room_types', 'name')->ignore($roomType),
            ],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'night_rate' => ['sometimes', 'required', 'numeric', 'gt:0'],
        ], [
            'name.unique' => 'This room type already exists.',
            'night_rate.gt' => 'The nightly rate must be greater than zero.',
        ]);

        return response()->json([
            'data' => $hotelService->updateRoomType($roomType, $validated),
        ]);
    }
}
