<?php

use App\Http\Controllers\BillingReceiptController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GuestController;
use App\Http\Controllers\ReservationController;
use App\Http\Controllers\RoomController;
use App\Http\Controllers\RoomTypeController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::resource('rooms', RoomController::class)->only(['index', 'create', 'store', 'update']);
    Route::resource('room-types', RoomTypeController::class)->only(['index', 'create', 'store', 'update']);
    Route::resource('guests', GuestController::class)->only(['index', 'create', 'store', 'update']);
    Route::resource('reservations', ReservationController::class)->only(['index', 'create', 'store', 'update']);
    Route::resource('billing-receipts', BillingReceiptController::class)
        ->only(['index', 'create', 'store', 'update']);
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
