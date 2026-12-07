<?php

namespace App\Http\Requests;

use App\Models\RoomStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'room_type_id' => ['required', 'integer', 'exists:room_types,id'],
            'room_number' => ['required', 'string', 'max:20', 'unique:rooms,room_number'],
            'status' => ['sometimes', 'required', Rule::in(RoomStatus::values())],
        ];
    }

    public function messages(): array
    {
        return [
            'room_type_id.exists' => 'Select a valid room type.',
            'room_number.unique' => 'This room number is already in use.',
            'status.in' => 'Select a valid room status.',
        ];
    }
}
