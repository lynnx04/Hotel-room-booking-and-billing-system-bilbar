<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBillingReceiptRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reservation_id' => [
                'required',
                'integer',
                'exists:reservations,id',
                Rule::unique('billing_receipts', 'reservation_id'),
            ],
            'payment_method' => ['required', 'string', 'max:40'],
            'amount_paid' => ['required', 'numeric', 'gt:0'],
            'paid_at' => ['sometimes', 'nullable', 'date'],
        ];
    }

    public function messages(): array
    {
        return [
            'reservation_id.exists' => 'Select a valid reservation.',
            'reservation_id.unique' => 'A receipt already exists for this reservation.',
            'amount_paid.gt' => 'The payment amount must be greater than zero.',
        ];
    }
}
