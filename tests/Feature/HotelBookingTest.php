<?php

namespace Tests\Feature;

use App\Models\Guest;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HotelBookingTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_creates_repeatable_hotel_demo_data(): void
    {
        $seeder = app(DatabaseSeeder::class);
        $seeder->run();
        $seeder->run();

        $this->assertDatabaseCount('guests', 3);
        $this->assertDatabaseCount('room_types', 3);
        $this->assertDatabaseCount('rooms', 4);
        $this->assertDatabaseCount('reservations', 2);
        $this->assertDatabaseCount('billing_receipts', 2);
        $this->assertDatabaseHas('reservations', [
            'total_nights' => 2,
            'total_cost' => '5000.00',
        ]);
        $this->assertDatabaseHas('rooms', [
            'room_number' => '301',
            'status' => 'maintenance',
        ]);
    }

    public function test_room_endpoints_return_dependency_data_and_create_a_room(): void
    {
        $this->actingAs(User::factory()->create());
        $roomType = RoomType::create([
            'name' => 'Deluxe',
            'description' => 'Large room',
            'night_rate' => 125.50,
        ]);

        $this->getJson('/rooms/create')
            ->assertOk()
            ->assertJsonPath('room_types.0.id', $roomType->id);

        $roomResponse = $this->postJson('/rooms', [
            'room_type_id' => $roomType->id,
            'room_number' => ' <b>101</b> ',
        ])->assertCreated()
            ->assertJsonPath('data.room_number', '101');

        $this->putJson('/rooms/'.$roomResponse->json('data.id'), [
            'status' => 'maintenance',
        ])->assertOk()
            ->assertJsonPath('data.status', 'maintenance');

        $this->assertDatabaseHas('rooms', [
            'room_number' => '101',
            'status' => 'maintenance',
        ]);
    }

    public function test_room_types_can_be_created_and_updated(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->postJson('/room-types', [
            'name' => ' <b>Deluxe King</b> ',
            'description' => ' Spacious room ',
            'night_rate' => 2500,
        ])->assertCreated()
            ->assertJsonPath('data.name', 'Deluxe King')
            ->assertJsonPath('data.description', 'Spacious room');

        $this->putJson('/room-types/'.$response->json('data.id'), [
            'night_rate' => 2750,
        ])->assertOk()
            ->assertJsonPath('data.night_rate', '2750.00');
    }

    public function test_guest_endpoints_validate_and_sanitize_guest_details(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/guests/create')
            ->assertOk()
            ->assertJsonPath('fields.0', 'name');

        $response = $this->postJson('/guests', [
            'name' => ' <b>Alex Guest</b> ',
            'email' => ' ALEX@example.com ',
            'phone' => '+1 (555) 123-4567',
        ])->assertCreated()
            ->assertJsonPath('data.name', 'Alex Guest')
            ->assertJsonPath('data.email', 'alex@example.com')
            ->assertJsonPath('data.phone', '+15551234567');

        $guestId = $response->json('data.id');
        $this->putJson('/guests/'.$guestId, [
            'phone' => '00 44 20 1234 5678',
        ])->assertOk()
            ->assertJsonPath('data.phone', '+442012345678');

        $this->getJson('/guests')
            ->assertOk()
            ->assertJsonPath('data.0.id', $guestId);

        $this->postJson('/guests', [
            'name' => 'Another Guest',
            'email' => 'alex@example.com',
            'phone' => '5551234567',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_reservation_totals_dates_and_payment_are_created_by_the_service(): void
    {
        $this->actingAs(User::factory()->create());
        $guest = Guest::create([
            'name' => 'Alex Guest',
            'email' => 'alex@example.com',
            'phone' => '+1 (555) 123-4567',
        ]);
        $room = $this->createRoom();

        $response = $this->postJson('/reservations', [
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-11-10',
            'check_out_date' => '2026-11-13',
            'total_cost' => 0,
            'total_nights' => 999,
            'payment_method' => 'cash',
        ])->assertCreated()
            ->assertJsonPath('data.total_nights', 3)
            ->assertJsonPath('data.total_cost', '376.50')
            ->assertJsonPath('data.check_in_date', '2026-11-10')
            ->assertJsonPath('data.billing_receipt.payment_method', 'cash');

        $this->assertDatabaseHas('billing_receipts', [
            'reservation_id' => $response->json('data.id'),
            'amount_paid' => '376.50',
        ]);
        $this->assertDatabaseHas('guests', [
            'id' => $guest->id,
            'phone' => '+15551234567',
        ]);
    }

    public function test_room_under_maintenance_cannot_be_reserved(): void
    {
        $this->actingAs(User::factory()->create());
        $guest = Guest::create([
            'name' => 'Alex Guest',
            'email' => 'alex@example.com',
            'phone' => '15551234567',
        ]);
        $room = $this->createRoom(['status' => 'maintenance']);

        $this->postJson('/reservations', [
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-11-10',
            'check_out_date' => '2026-11-11',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('room_id');

        $this->assertDatabaseCount('reservations', 0);
    }

    public function test_room_with_capitalized_maintenance_status_cannot_be_reserved(): void
    {
        $this->actingAs(User::factory()->create());
        $guest = Guest::create([
            'name' => 'Alex Guest',
            'email' => 'alex@example.com',
            'phone' => '15551234567',
        ]);
        $room = $this->createRoom(['status' => 'Maintenance']);

        $this->postJson('/reservations', [
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-11-10',
            'check_out_date' => '2026-11-11',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('room_id');

        $this->assertDatabaseCount('reservations', 0);
    }

    public function test_reservation_updates_recalculate_totals_and_prevent_overlapping_bookings(): void
    {
        $this->actingAs(User::factory()->create());
        $guest = Guest::create([
            'name' => 'Alex Guest',
            'email' => 'alex@example.com',
            'phone' => '15551234567',
        ]);
        $room = $this->createRoom();
        $reservation = Reservation::create([
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-11-10',
            'check_out_date' => '2026-11-11',
            'total_nights' => 1,
            'total_cost' => 125.50,
            'status' => 'confirmed',
        ]);

        $this->putJson('/reservations/'.$reservation->id, [
            'check_out_date' => '2026-11-12',
        ])->assertOk()
            ->assertJsonPath('data.total_nights', 2)
            ->assertJsonPath('data.total_cost', '251.00');

        $this->postJson('/reservations', [
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-11-11',
            'check_out_date' => '2026-11-13',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('room_id');
    }

    private function createRoom(array $attributes = []): Room
    {
        $roomType = RoomType::create([
            'name' => 'Standard',
            'description' => null,
            'night_rate' => 125.50,
        ]);

        return Room::create(array_merge([
            'room_type_id' => $roomType->id,
            'room_number' => '101',
            'status' => 'available',
        ], $attributes));
    }
}
