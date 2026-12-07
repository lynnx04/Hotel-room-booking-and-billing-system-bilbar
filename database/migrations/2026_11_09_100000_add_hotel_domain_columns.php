<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('guests', 'name')) {
            Schema::table('guests', function (Blueprint $table) {
                $table->string('name');
                $table->string('email')->unique();
                $table->string('phone', 32);
            });
        }

        if (! Schema::hasColumn('room_types', 'name')) {
            Schema::table('room_types', function (Blueprint $table) {
                $table->string('name')->unique();
                $table->text('description')->nullable();
                $table->decimal('night_rate', 10, 2);
            });
        }

        if (! Schema::hasColumn('rooms', 'room_type_id')) {
            Schema::table('rooms', function (Blueprint $table) {
                $table->foreignId('room_type_id')->constrained()->restrictOnDelete();
                $table->string('room_number', 20)->unique();
                $table->string('status', 20)->default('available');
                $table->index(['room_type_id', 'status']);
            });
        }

        if (! Schema::hasColumn('reservations', 'guest_id')) {
            Schema::table('reservations', function (Blueprint $table) {
                $table->foreignId('guest_id')->constrained()->restrictOnDelete();
                $table->foreignId('room_id')->constrained()->restrictOnDelete();
                $table->date('check_in_date');
                $table->date('check_out_date');
                $table->unsignedSmallInteger('total_nights');
                $table->decimal('total_cost', 10, 2);
                $table->string('status', 20)->default('confirmed');
                $table->index(['room_id', 'check_in_date', 'check_out_date']);
                $table->index('status');
            });
        }

        if (! Schema::hasColumn('billing_receipts', 'reservation_id')) {
            Schema::table('billing_receipts', function (Blueprint $table) {
                $table->foreignId('reservation_id')->unique()->constrained()->cascadeOnDelete();
                $table->string('payment_method', 40);
                $table->decimal('amount_paid', 10, 2);
                $table->timestamp('paid_at');
            });
        }
    }

    public function down(): void
    {
        Schema::table('billing_receipts', function (Blueprint $table) {
            $table->dropForeign(['reservation_id']);
            $table->dropUnique(['reservation_id']);
            $table->dropColumn(['reservation_id', 'payment_method', 'amount_paid', 'paid_at']);
        });

        Schema::table('reservations', function (Blueprint $table) {
            $table->dropForeign(['guest_id']);
            $table->dropForeign(['room_id']);
            $table->dropIndex(['room_id', 'check_in_date', 'check_out_date']);
            $table->dropIndex(['status']);
            $table->dropColumn([
                'guest_id', 'room_id', 'check_in_date', 'check_out_date',
                'total_nights', 'total_cost', 'status',
            ]);
        });

        Schema::table('rooms', function (Blueprint $table) {
            $table->dropForeign(['room_type_id']);
            $table->dropUnique(['room_number']);
            $table->dropIndex(['room_type_id', 'status']);
            $table->dropColumn(['room_type_id', 'room_number', 'status']);
        });

        Schema::table('room_types', function (Blueprint $table) {
            $table->dropUnique(['name']);
            $table->dropColumn(['name', 'description', 'night_rate']);
        });

        Schema::table('guests', function (Blueprint $table) {
            $table->dropUnique(['email']);
            $table->dropColumn(['name', 'email', 'phone']);
        });
    }
};
