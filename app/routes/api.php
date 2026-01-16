<?php

use App\Http\Controllers\BffUserController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| APP_ROLE環境変数によってBFFとバックエンドで使用するコントローラーを切り替え
|
*/

$appRole = config('app.role');

if ($appRole === 'bff') {
    // BFF: バックエンドAPIを呼び出すコントローラーを使用
    Route::get('/users', [BffUserController::class, 'index']);
    Route::post('/users', [BffUserController::class, 'store']);
    Route::get('/users/{id}', [BffUserController::class, 'show']);
    Route::put('/users/{id}', [BffUserController::class, 'update']);
    Route::delete('/users/{id}', [BffUserController::class, 'destroy']);
} else {
    // Backend: 直接DBにアクセスするコントローラーを使用
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::get('/users/{id}', [UserController::class, 'show']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::delete('/users/{id}', [UserController::class, 'destroy']);
}

// Health check endpoint (共通)
Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'role' => config('app.role'),
        'timestamp' => now()->toIso8601String(),
    ]);
});
