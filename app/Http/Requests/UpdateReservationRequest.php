<?php

namespace App\Http\Requests;

use App\Models\ReservationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReservationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'guest_id' => ['sometimes', 'required', 'integer', 'exists:guests,id'],
            'room_id' => ['sometimes', 'required', 'integer', 'exists:rooms,id'],
            'check_in_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'check_out_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'status' => ['sometimes', 'required', Rule::in(ReservationStatus::values())],
        ];
    }

    public function messages(): array
    {
        return [
            'guest_id.exists' => 'Select a valid guest.',
            'room_id.exists' => 'Select a valid room.',
            'check_in_date.date_format' => 'The check-in date must use YYYY-MM-DD format.',
            'check_out_date.date_format' => 'The check-out date must use YYYY-MM-DD format.',
            'status.in' => 'Select a valid reservation status.',
        ];
    }
}
