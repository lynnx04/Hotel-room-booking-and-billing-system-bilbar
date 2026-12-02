<?php

namespace Tests\Feature;

use App\Models\Guest;
use App\Models\Reservation;
use App\Models\ReservationStatus;
use App\Models\Room;
use App\Models\RoomStatus;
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
            ->assertJsonPath('room_types.0.id', $roomType->id)
            ->assertJsonPath('statuses', RoomStatus::values());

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

    public function test_hotel_resource_routes_render_their_inertia_pages_for_browser_visits(): void
    {
        $this->actingAs(User::factory()->create());

        foreach ([
            '/guests' => 'hotel/guests',
            '/guests/create' => 'hotel/guests',
            '/reservations' => 'hotel/reservations',
            '/reservations/create' => 'hotel/reservations',
            '/rooms' => 'hotel/rooms',
            '/rooms/create' => 'hotel/rooms',
            '/room-types' => 'hotel/room-types',
            '/room-types/create' => 'hotel/room-types',
            '/billing-receipts' => 'hotel/billing-receipts',
            '/billing-receipts/create' => 'hotel/billing-receipts',
        ] as $path => $component) {
            $this->get($path)
                ->assertOk()
                ->assertInertia(fn ($page) => $page->component($component));
        }
    }

    public function test_hotel_resource_forms_submit_through_inertia_and_redirect_to_their_indexes(): void
    {
        $this->actingAs(User::factory()->create())->withHeaders([
            'Accept' => 'text/html, application/xhtml+xml',
            'X-Inertia' => 'true',
            'X-Requested-With' => 'XMLHttpRequest',
        ]);

        $this->post('/guests', [
            'name' => 'Inertia Guest',
            'email' => 'inertia@example.com',
            'phone' => '+15551234567',
        ])->assertRedirect(route('guests.index'));
        $guest = Guest::query()->where('email', 'inertia@example.com')->firstOrFail();

        $this->post('/room-types', [
            'name' => 'Inertia Standard',
            'description' => 'Standard room',
            'night_rate' => 125.50,
        ])->assertRedirect(route('room-types.index'));
        $roomType = RoomType::query()->where('name', 'Inertia Standard')->firstOrFail();

        $this->post('/rooms', [
            'room_type_id' => $roomType->id,
            'room_number' => '901',
        ])->assertRedirect(route('rooms.index'));
        $room = Room::query()->where('room_number', '901')->firstOrFail();

        $this->post('/reservations', [
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-12-01',
            'check_out_date' => '2026-12-02',
        ])->assertRedirect(route('reservations.index'));
        $reservation = Reservation::query()->where('guest_id', $guest->id)->firstOrFail();

        $this->post('/billing-receipts', [
            'reservation_id' => $reservation->id,
            'payment_method' => 'cash',
            'amount_paid' => 125.50,
        ])->assertRedirect(route('billing-receipts.index'));

        $this->put('/guests/'.$guest->id, ['phone' => '+15557654321'])
            ->assertRedirect(route('guests.index'));
        $this->put('/room-types/'.$roomType->id, ['night_rate' => 150])
            ->assertRedirect(route('room-types.index'));
        $this->put('/reservations/'.$reservation->id, ['status' => 'confirmed'])
            ->assertRedirect(route('reservations.index'));
        $receipt = $reservation->billingReceipt()->firstOrFail();
        $this->put('/billing-receipts/'.$receipt->id, ['amount_paid' => 100])
            ->assertRedirect(route('billing-receipts.index'));
        $this->put('/rooms/'.$room->id, ['status' => 'maintenance'])
            ->assertRedirect(route('rooms.index'));
    }

    public function test_reservation_lookup_and_index_endpoints_return_required_fields(): void
    {
        $this->actingAs(User::factory()->create());
        $guest = Guest::create([
            'name' => 'Alex Guest',
            'email' => 'alex@example.com',
            'phone' => '+15551234567',
        ]);
        $room = $this->createRoom();
        $reservation = Reservation::create([
            'guest_id' => $guest->id,
            'room_id' => $room->id,
            'check_in_date' => '2026-11-10',
            'check_out_date' => '2026-11-12',
            'total_nights' => 2,
            'total_cost' => 251,
            'status' => 'confirmed',
        ]);

        $this->getJson('/reservations/create')
            ->assertOk()
            ->assertJsonPath('guests.0.email', 'alex@example.com')
            ->assertJsonPath('rooms.0.room_number', '101')
            ->assertJsonPath('rooms.0.room_type.name', 'Standard')
            ->assertJsonPath('statuses', ReservationStatus::values());

        $this->getJson('/reservations')
            ->assertOk()
            ->assertJsonPath('data.0.id', $reservation->id)
            ->assertJsonPath('data.0.guest.name', 'Alex Guest')
            ->assertJsonPath('data.0.room.room_type.name', 'Standard');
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
            'status' => 'pending',
            'total_cost' => 0,
            'total_nights' => 999,
            'payment_method' => 'cash',
        ])->assertCreated()
            ->assertJsonPath('data.total_nights', 3)
            ->assertJsonPath('data.total_cost', '376.50')
            ->assertJsonPath('data.check_in_date', '2026-11-10')
            ->assertJsonPath('data.status', 'pending')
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
