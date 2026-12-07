<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBillingReceiptRequest;
use App\Http\Requests\UpdateBillingReceiptRequest;
use App\Models\BillingReceipt;
use App\Models\Reservation;
use App\Services\HotelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BillingReceiptController extends Controller
{
    public function __construct(
        private readonly HotelService $hotelService,
    ) {}

    public function index(Request $request): JsonResponse|Response
    {
        $receipts = BillingReceipt::query()
            ->select(['id', 'reservation_id', 'payment_method', 'amount_paid', 'paid_at'])
            ->with([
                'reservation:id,guest_id,room_id,check_in_date,check_out_date,total_nights,total_cost,status',
                'reservation.guest:id,name,email,phone',
                'reservation.room:id,room_type_id,room_number,status',
                'reservation.room.roomType:id,name,night_rate',
            ])
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->paginate(15);

        if ($request->expectsJson()) {
            return response()->json($receipts);
        }

        return Inertia::render('hotel/billing-receipts', [
            'mode' => 'index',
            'billingReceipts' => $receipts,
            'success' => $request->session()->get('success'),
        ]);
    }

    public function create(Request $request): JsonResponse|Response
    {
        $reservations = Reservation::query()
            ->select(['id', 'guest_id', 'room_id', 'total_cost'])
            ->with([
                'guest:id,name',
                'room:id,room_number',
            ])
            ->whereDoesntHave('billingReceipt')
            ->latest()
            ->get();

        if ($request->expectsJson()) {
            return response()->json(['reservations' => $reservations]);
        }

        return Inertia::render('hotel/billing-receipts', [
            'mode' => 'create',
            'reservations' => $reservations,
        ]);
    }

    public function store(StoreBillingReceiptRequest $request): JsonResponse|RedirectResponse
    {
        $receipt = $this->hotelService->createBillingReceipt($request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $receipt], 201);
        }

        return to_route('billing-receipts.index')->with('success', 'Receipt created successfully.');
    }

    public function update(
        UpdateBillingReceiptRequest $request,
        int $billingReceipt,
    ): JsonResponse|RedirectResponse {
        $receipt = $this->hotelService->updateBillingReceipt($billingReceipt, $request->validated());

        if ($request->expectsJson()) {
            return response()->json(['data' => $receipt]);
        }

        return to_route('billing-receipts.index')->with('success', 'Receipt updated successfully.');
    }
}
