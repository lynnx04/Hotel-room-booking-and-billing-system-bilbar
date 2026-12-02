<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoomTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('room_types', 'name')->ignore($this->route('room_type')),
            ],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'night_rate' => ['sometimes', 'required', 'numeric', 'gt:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'This room type already exists.',
            'night_rate.gt' => 'The nightly rate must be greater than zero.',
        ];
    }
}
