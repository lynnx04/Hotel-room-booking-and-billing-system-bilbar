<?php

namespace App\Http\Controllers;

use App\Models\BillingReceipt;
use App\Models\Reservation;
use App\Services\HotelService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BillingReceiptController extends Controller
{
    public function index()
    {
        return response()->json(
            BillingReceipt::query()
                ->with(['reservation.guest', 'reservation.room.roomType'])
                ->latest('paid_at')
                ->paginate(15)
        );
    }

    public function create()
    {
        return response()->json([
            'reservations' => Reservation::query()
                ->with(['guest', 'room.roomType'])
                ->whereDoesntHave('billingReceipt')
                ->latest()
                ->get(),
        ]);
    }

    public function store(Request $request, HotelService $hotelService)
    {
        $validated = $request->validate([
            'reservation_id' => [
                'required',
                'integer',
                'exists:reservations,id',
                Rule::unique('billing_receipts', 'reservation_id'),
            ],
            'payment_method' => ['required', 'string', 'max:40'],
            'amount_paid' => ['required', 'numeric', 'gt:0'],
            'paid_at' => ['sometimes', 'nullable', 'date'],
        ], [
            'reservation_id.exists' => 'Select a valid reservation.',
            'reservation_id.unique' => 'A receipt already exists for this reservation.',
            'amount_paid.gt' => 'The payment amount must be greater than zero.',
        ]);
        $receipt = $hotelService->createBillingReceipt($validated);

        return response()->json(['data' => $receipt], 201);
    }

    public function update(
        Request $request,
        int $billingReceipt,
        HotelService $hotelService,
    ) {
        $validated = $request->validate([
            'payment_method' => ['sometimes', 'required', 'string', 'max:40'],
            'amount_paid' => ['sometimes', 'required', 'numeric', 'gt:0'],
            'paid_at' => ['sometimes', 'nullable', 'date'],
        ], [
            'amount_paid.gt' => 'The payment amount must be greater than zero.',
        ]);

        return response()->json([
            'data' => $hotelService->updateBillingReceipt($billingReceipt, $validated),
        ]);
    }
}
