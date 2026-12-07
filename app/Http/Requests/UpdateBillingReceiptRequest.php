<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateBillingReceiptRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'payment_method' => ['sometimes', 'required', 'string', 'max:40'],
            'amount_paid' => ['sometimes', 'required', 'numeric', 'gt:0'],
            'paid_at' => ['sometimes', 'nullable', 'date'],
        ];
    }

    public function messages(): array
    {
        return [
            'amount_paid.gt' => 'The payment amount must be greater than zero.',
        ];
    }
}
