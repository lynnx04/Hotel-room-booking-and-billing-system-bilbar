<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRoomTypeRequest;
use App\Http\Requests\UpdateRoomTypeRequest;
use App\Models\RoomType;
use App\Services\HotelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RoomTypeController extends Controller
{
    public function __construct(
        private readonly HotelService $hotelService,
    ) {}

    public function index(Request $request): JsonResponse|Response
    {
        $roomTypes = RoomType::query()
            ->select(['id', 'name', 'description', 'night_rate'])
            ->withCount('rooms')
            ->orderBy('name')
            ->paginate(15);

        if ($request->expectsJson()) {
            return response()->json($roomTypes);
        }

        return Inertia::render('hotel/room-types', [
            'mode' => 'index',
            'roomTypes' => $roomTypes,
            'success' => $request->session()->get('success'),
        ]);
    }

    public function create(Request $request): JsonResponse|Response
    {
        $fields = ['name', 'description', 'night_rate'];

        if ($request->expectsJson()) {
            return response()->json(['fields' => $fields]);
        }

        return Inertia::render('hotel/room-types', [
            'mode' => 'create',
        ]);
    }

    public function store(StoreRoomTypeRequest $request): JsonResponse|RedirectResponse
    {
        $roomType = $this->hotelService->createRoomType($request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $roomType], 201);
        }

        return to_route('room-types.index')->with('success', 'Room type created successfully.');
    }

    public function update(
        UpdateRoomTypeRequest $request,
        int $roomType,
    ): JsonResponse|RedirectResponse
    {
        $updatedRoomType = $this->hotelService->updateRoomType($roomType, $request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $updatedRoomType]);
        }

        return to_route('room-types.index')->with('success', 'Room type updated successfully.');
    }
}
