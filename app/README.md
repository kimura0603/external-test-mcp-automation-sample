# Test Automation App

BFF/Backend構成のLaravel 8アプリケーション

## ローカル開発

### 起動

```bash
make up
```

### マイグレーション

```bash
make migrate
```

### その他のコマンド

```bash
make down          # コンテナ停止
make build         # ビルド
make rebuild       # 再ビルド（キャッシュなし）
make logs          # ログ表示
make fresh         # DBリセット＆マイグレーション
make seed          # シーダー実行
make shell-bff     # BFFコンテナに接続
make shell-backend # Backendコンテナに接続
make db-shell      # PostgreSQLに接続
```

## 本番環境（Fargate + Aurora）

### マイグレーション実行

ECS Run Taskで一時的にタスクを起動して実行：

```bash
aws ecs run-task \
  --cluster <cluster-name> \
  --task-definition <task-definition> \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[<subnet-id>],securityGroups=[<sg-id>],assignPublicIp=DISABLED}" \
  --overrides '{
    "containerOverrides": [{
      "name": "<container-name>",
      "command": ["php", "artisan", "migrate", "--force"]
    }]
  }'
```

パラメータ：
- `<cluster-name>`: ECSクラスター名
- `<task-definition>`: タスク定義名（例：`my-app:1`）
- `<subnet-id>`: VPC内のプライベートサブネット
- `<sg-id>`: Aurora接続を許可したセキュリティグループ
- `<container-name>`: タスク定義内のコンテナ名
