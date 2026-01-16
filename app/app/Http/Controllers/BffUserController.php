<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * BFF User Controller
 * BFFからバックエンドAPIを呼び出してユーザー操作を行う
 */
class BffUserController extends Controller
{
    private function getBackendUrl(): string
    {
        return config('app.backend_url');
    }

    private function httpClient(): PendingRequest
    {
        return Http::acceptJson()->timeout(10);
    }

    private function handleRequest(callable $callback): JsonResponse
    {
        try {
            $response = $callback();
            return response()->json(
                $response->json() ?? ['error' => 'Empty response from backend'],
                $response->status()
            );
        } catch (ConnectionException $e) {
            return response()->json([
                'error' => 'Backend connection failed',
                'message' => $e->getMessage(),
            ], 502);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Internal server error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function index(): JsonResponse
    {
        return $this->handleRequest(fn () =>
            $this->httpClient()->get("{$this->getBackendUrl()}/api/users")
        );
    }

    public function store(Request $request): JsonResponse
    {
        return $this->handleRequest(fn () =>
            $this->httpClient()->post("{$this->getBackendUrl()}/api/users", $request->all())
        );
    }

    public function show(int $id): JsonResponse
    {
        return $this->handleRequest(fn () =>
            $this->httpClient()->get("{$this->getBackendUrl()}/api/users/{$id}")
        );
    }

    public function update(Request $request, int $id): JsonResponse
    {
        return $this->handleRequest(fn () =>
            $this->httpClient()->put("{$this->getBackendUrl()}/api/users/{$id}", $request->all())
        );
    }

    public function destroy(int $id): JsonResponse
    {
        return $this->handleRequest(fn () =>
            $this->httpClient()->delete("{$this->getBackendUrl()}/api/users/{$id}")
        );
    }
}
