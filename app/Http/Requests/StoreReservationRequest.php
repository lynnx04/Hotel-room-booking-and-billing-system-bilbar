<?php

namespace App\Http\Requests;

use App\Models\ReservationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReservationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'guest_id' => ['required', 'integer', 'exists:guests,id'],
            'room_id' => ['required', 'integer', 'exists:rooms,id'],
            'check_in_date' => ['required', 'date_format:Y-m-d'],
            'check_out_date' => ['required', 'date_format:Y-m-d', 'after:check_in_date'],
            'status' => ['sometimes', 'required', Rule::in(ReservationStatus::values())],
            'payment_method' => ['nullable', 'string', 'max:40'],
        ];
    }

    public function messages(): array
    {
        return [
            'guest_id.exists' => 'Select a valid guest.',
            'room_id.exists' => 'Select a valid room.',
            'check_in_date.date_format' => 'The check-in date must use YYYY-MM-DD format.',
            'check_out_date.date_format' => 'The check-out date must use YYYY-MM-DD format.',
            'check_out_date.after' => 'The check-out date must be after the check-in date.',
            'status.in' => 'Select a valid reservation status.',
        ];
    }
}
