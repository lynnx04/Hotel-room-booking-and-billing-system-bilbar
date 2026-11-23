<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\BillingReceipt;
use App\Models\Reservation;
use App\Services\HotelService;

class BillingReceiptController extends Controller
{
    public function index()
    {
        return response()->json(
            BillingReceipt::query()
                ->with([
                    'reservation:id,guest_id,room_id,check_in_date,check_out_date,total_nights,total_cost,status',
                    'reservation.guest:id,name,email,phone',
                    'reservation.room:id,room_type_id,room_number,status',
                    'reservation.room.roomType:id,name,night_rate',
                ])
                ->latest('paid_at')
                ->paginate(15)
        );
    }

    public function create()
    {
        return response()->json([
            'reservations' => Reservation::query()
                ->select(['id', 'guest_id', 'room_id', 'total_cost'])
                ->with([
                    'guest:id,name',
                    'room:id,room_number',
                ])
                ->whereDoesntHave('billingReceipt')
                ->latest()
                ->get(),
        ]);
    }

    public function store(Request $request, HotelService $hotelService)
    {
        $receipt = $hotelService->createBillingReceipt($request->all());

        return response()->json(['data' => $receipt], 201);
    }

    public function update(
        Request $request,
        int $billingReceipt,
        HotelService $hotelService,
    ) {
        return response()->json([
            'data' => $hotelService->updateBillingReceipt($billingReceipt, $request->all()),
        ]);
    }
}
