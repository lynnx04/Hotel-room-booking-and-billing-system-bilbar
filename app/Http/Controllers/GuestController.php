<?php

namespace App\Http\Controllers;

use App\Models\Guest;
use App\Services\HotelService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GuestController extends Controller
{
    public function index()
    {
        return response()->json(
            Guest::query()
                ->with('reservations') // sala
                ->orderBy('name')
                ->paginate(15)
        );
    }

    public function create()
    {
        return response()->json([
            'fields' => ['name', 'email', 'phone'],
        ]);
    }

    public function store(Request $request, HotelService $hotelService)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('guests', 'email')],
            'phone' => ['required', 'string', 'max:32'],
        ], [
            'name.required' => 'Enter the guest name.',
            'email.required' => 'Enter the guest email address.',
            'email.email' => 'Enter a valid email address.',
            'email.unique' => 'This email address is already registered.',
            'phone.required' => 'Enter the guest phone number.',
        ]);
        $guest = $hotelService->createGuest($validated);

        return response()->json(['data' => $guest], 201);
    }

    public function update(Request $request, int $guest, HotelService $hotelService)
    {
        // same also - must be in the FORM REQUEST class
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('guests', 'email')->ignore($guest),
            ],
            'phone' => ['sometimes', 'required', 'string', 'max:32'],
        ], [
            'name.required' => 'Enter the guest name.',
            'email.email' => 'Enter a valid email address.',
            'email.unique' => 'This email address is already registered.',
            'phone.required' => 'Enter the guest phone number.',
        ]);

        return response()->json([
            'data' => $hotelService->updateGuest($guest, $validated),
        ]);
    }
}
