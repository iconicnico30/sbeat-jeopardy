<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('games', function (Blueprint $table) {
            if (!Schema::hasColumn('games', 'mode')) {
                $table->string('mode', 20)->default('classic')->after('status');
            }
            if (!Schema::hasColumn('games', 'category_display')) {
                $table->string('category_display', 20)->default('hidden')->after('mode');
            }
            if (!Schema::hasColumn('games', 'points_reveal')) {
                $table->string('points_reveal', 20)->default('on_open')->after('category_display');
            }
        });
    }

    public function down(): void
    {
        Schema::table('games', function (Blueprint $table) {
            $cols = array_filter(
                ['mode', 'category_display', 'points_reveal'],
                fn (string $col) => Schema::hasColumn('games', $col)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
