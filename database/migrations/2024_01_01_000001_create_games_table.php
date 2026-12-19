<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('games', function (Blueprint $table) {
            $table->id();
            $table->string('title')->nullable();
            $table->string('host_identifier')->nullable()->index();
            $table->json('board_data'); // Stores the entire game board structure
            $table->json('settings')->nullable(); // Timer, team names, etc.
            $table->enum('status', ['setup', 'active', 'final_jeopardy', 'completed'])->default('setup');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('games');
    }
};
