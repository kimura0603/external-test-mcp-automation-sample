.PHONY: up down build rebuild logs migrate fresh seed shell-bff shell-backend db-shell

# コンテナ起動
up:
	docker compose up -d

# コンテナ停止
down:
	docker compose down

# ビルド
build:
	docker compose build

# 再ビルド（キャッシュなし）
rebuild:
	docker compose build --no-cache

# ログ表示
logs:
	docker compose logs -f

# マイグレーション実行
migrate:
	docker compose exec backend php artisan migrate --force

# マイグレーションリセット＆再実行
fresh:
	docker compose exec backend php artisan migrate:fresh --force

# シーダー実行
seed:
	docker compose exec backend php artisan db:seed --force

# BFFコンテナにシェル接続
shell-bff:
	docker compose exec bff bash

# Backendコンテナにシェル接続
shell-backend:
	docker compose exec backend bash

# DBコンテナにシェル接続
db-shell:
	docker compose exec db psql -U testadmin -d testdb
