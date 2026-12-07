<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreGuestRequest;
use App\Http\Requests\UpdateGuestRequest;
use App\Models\Guest;
use App\Services\HotelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GuestController extends Controller
{
    public function __construct(
        private readonly HotelService $hotelService,
    ) {}

    public function index(Request $request): JsonResponse|Response
    {
        $guests = Guest::query()
            ->select(['id', 'name', 'email', 'phone'])
            ->with('reservations')
            ->withCount('reservations')
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(15);

        if ($request->expectsJson()) {
            return response()->json($guests);
        }

        return Inertia::render('hotel/guests', [
            'mode' => 'index',
            'guests' => $guests,
            'success' => $request->session()->get('success'),
        ]);
    }

    public function create(Request $request): JsonResponse|Response
    {
        if ($request->expectsJson()) {
            return response()->json([
                'fields' => ['name', 'email', 'phone'],
            ]);
        }

        return Inertia::render('hotel/guests', [
            'mode' => 'create',
        ]);
    }

    public function store(StoreGuestRequest $request): JsonResponse|RedirectResponse
    {
        $guest = $this->hotelService->createGuest($request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $guest], 201);
        }

        return to_route('guests.index')->with('success', 'Guest created successfully.');
    }

    public function update(
        UpdateGuestRequest $request,
        int $guest,
    ): JsonResponse|RedirectResponse
    {
        $updatedGuest = $this->hotelService->updateGuest($guest, $request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $updatedGuest]);
        }

        return to_route('guests.index')->with('success', 'Guest updated successfully.');
    }
}
